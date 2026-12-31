/* Weitere Animationen für bestimmte Zauber und natürliche Waffen. Baut wie fxspells.js auf fx.js auf. */
(function () {
  'use strict';
  var K = window.WizFx.kit, TAU = Math.PI * 2, rnd = K.rnd, clamp = K.clamp, out3 = K.out3, glow = K.glow, poly = K.poly, S = K.SND, tone = K.tone, noise = K.noise, E = {};
  function many(n, f) { var a = []; for (var i = 0; i < n; i++) a.push(f(i)); return a; }
  function ease(x) { x = clamp(x); return x * x * (3 - 2 * x); }
  S.rip = function (at) { for (var i = 0; i < 3; i++) noise(at + i * 0.06, 0.16, 0.6, 'highpass', 1500, 5200); };
  S.chomp = function (at) { tone(at, 220, 60, 0.12, 0.8, 'square'); noise(at, 0.1, 0.7, 'lowpass', 1800, 300); noise(at + 0.12, 0.2, 0.3, 'bandpass', 900, 400, 3); };
  S.growl = function (at) { tone(at, 90, 60, 0.7, 0.35, 'sawtooth', 0.15); noise(at, 0.7, 0.25, 'lowpass', 300, 180, 3, 0.15); };
  S.beam = function (at) { tone(at, 1500, 240, 0.7, 0.22, 'sawtooth'); noise(at, 0.8, 0.35, 'bandpass', 2600, 700, 4); };
  S.hail = function (at) { for (var i = 0; i < 22; i++) { var q = at + 0.15 + Math.random() * 1.2; tone(q, 2200 + Math.random() * 2000, 900, 0.07, 0.12, 'triangle'); noise(q, 0.06, 0.35, 'highpass', 3000, 1500); } };
  S.roll = function (at) { noise(at, 1.2, 0.55, 'lowpass', 180, 500, 1, 0.3); };

  /* f(c, t, k, fade, miss): Trefferzeitpunkt hitAt; bei „Daneben“ zieht der Angriff am Ziel vorbei */
  function fx(dur, hitAt, snd, shake, make) {
    return function (W, H, miss) {
      var g = { W: W, H: H, cx: W / 2, cy: H * 0.45, M: Math.min(W, H), miss: miss, hit: hitAt }, draw = make(g);
      return { dur: dur, hitAt: hitAt, shake: miss ? 0 : shake,
        snd: function () { snd.forEach(function (n) { if (!(miss && n[2])) K.sound(n[0], n[1]); }); if (miss) K.sound('miss', hitAt); },
        draw: function (c, t) { c.lineCap = 'round'; c.lineJoin = 'round'; draw(c, t, out3(t / 0.6), 1 - clamp((t - (dur - 0.5)) / 0.5)); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; } };
    };
  }
  function burst(c, x, y, r, a, col) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, x, y, r, col, a); c.restore(); }
  function ring(c, x, y, r, w, col) { if (r <= 0 || w <= 0) return; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); }

  /* Feuerball: glühende Perle, dann große Explosion */
  E.fireball = fx(2.5, 0.75, [['whoosh', 0.1], ['boom', 0.75, 1], ['fire', 0.75, 1]], 30, function (g) {
    var P = many(120, function () { return [rnd(0, TAU), rnd(0.25, 1.15), rnd(20, 70), rnd(0, 1)]; });
    return function (c, t, k, f) {
      var p = ease(t / g.hit), tx = g.miss ? g.W * 1.1 : g.cx, ty = g.miss ? g.H * 0.05 : g.cy, x = g.W * 0.02 + (tx - g.W * 0.02) * p, y = g.H * 0.9 + (ty - g.H * 0.9) * p - Math.sin(p * Math.PI) * g.H * 0.12;
      if (t < g.hit || g.miss) { for (var i = 0; i < 16; i++) burst(c, x - i * 13, y + i * 9, 46 - i * 2.4, 0.5 * (1 - i / 16) * f, i < 5 ? '255,220,120' : '255,110,30'); c.fillStyle = '#fff6d8'; c.globalAlpha = f; c.beginPath(); c.arc(x, y, 13, 0, TAU); c.fill(); return; }
      var q = t - g.hit, r = out3(q / 0.7) * g.M * 0.62; c.globalAlpha = f;
      burst(c, g.cx, g.cy, r * 1.5, 0.95 * (1 - q / 2), '255,120,20');
      P.forEach(function (a) { var rr = r * a[1] * (0.8 + 0.3 * Math.sin(q * 5 + a[0])), s = a[2] * (1 + q) * g.M / 700; glow(c, g.cx + Math.cos(a[0]) * rr, g.cy + Math.sin(a[0]) * rr * 0.86 - q * 60 * a[3], s * 1.7, a[3] > 0.6 ? '255,235,150' : a[3] > 0.25 ? '255,130,30' : '90,40,30', 0.6 * f); });
      if (q < 0.25) { c.globalAlpha = 1 - q / 0.25; c.fillStyle = '#fffbe8'; c.fillRect(-40, -40, g.W + 80, g.H + 80); }
      c.globalAlpha = f; ring(c, g.cx, g.cy, out3(q / 0.9) * g.M * 0.95, 16 * (1 - clamp(q / 0.9)), 'rgba(255,225,160,.9)');
    };
  });
  function beam(col, core, twist) { return fx(1.7, 0.4, [['beam', 0.15], ['zap', 0.4, 1]], 14, function (g) {
    var P = many(40, function () { return [rnd(0, TAU), rnd(120, 560), rnd(3, 9)]; });
    return function (c, t, k, f) {
      var x0 = -20, y0 = g.H * 0.82, tx = g.miss ? g.W * 1.15 : g.cx, ty = g.miss ? g.H * 0.02 : g.cy, p = ease((t - 0.12) / 0.28), w = (1 - clamp((t - 0.75) / 0.5)), dx = tx - x0, dy = ty - y0, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
      if (p <= 0) { burst(c, x0 + 60, y0 - 30, 160 * t / 0.12, 0.8, col); return; }
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = f * w;
      [[46, 0.22], [24, 0.45], [9, 1]].forEach(function (z, i) { c.strokeStyle = i === 2 ? core : 'rgba(' + col + ',' + z[1] + ')'; c.lineWidth = z[0] * g.M / 700 * (1 + 0.15 * Math.sin(t * 40)); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + dx * p, y0 + dy * p); c.stroke(); });
      if (twist) [0, Math.PI].forEach(function (o) { c.strokeStyle = 'rgba(' + col + ',.95)'; c.lineWidth = 5; c.beginPath(); for (var i = 0; i <= 60; i++) { var u = i / 60 * p, a = Math.sin(u * 26 - t * 22 + o) * 26 * g.M / 700; c.lineTo(x0 + dx * u + nx * a, y0 + dy * u + ny * a); } c.stroke(); });
      c.restore(); var q = t - g.hit; if (g.miss || q < 0) return; burst(c, g.cx, g.cy, g.M * 0.42 * (1 - q / 1.4), 0.95 * f, col);
      P.forEach(function (a) { var z = 1 - q / 0.9; if (z <= 0) return; c.fillStyle = core; c.globalAlpha = z; c.beginPath(); c.arc(g.cx + Math.cos(a[0]) * a[1] * q, g.cy + Math.sin(a[0]) * a[1] * q + 240 * q * q, a[2] * z, 0, TAU); c.fill(); });
    };
  }); }
  E.eldritch = beam('150,70,255', '#f0dcff', true); E.firebolt = beam('255,110,20', '#fff1c0', false); E.frostray = beam('90,190,255', '#eafaff', false); E.sickray = beam('110,220,50', '#efffd0', true); E.scorch = beam('255,70,20', '#ffe39a', true);
  /* Mondstrahl */
  E.moonbeam = fx(2.6, 0.7, [['choir', 0.05], ['magic', 0.6]], 6, function (g) {
    var P = many(70, function () { return [rnd(-1, 1), rnd(0, 1), rnd(1.5, 4.5), rnd(0.15, 0.5)]; });
    return function (c, t, k, f) {
      var w = g.M * 0.24 * ease((t - 0.2) / 0.6) * (g.miss ? 0.5 : 1), x = g.cx + (g.miss ? g.M * 0.35 : 0), y1 = g.cy + g.M * 0.3, r = g.M * 0.085; c.globalAlpha = f;
      glow(c, x, g.M * 0.12, r * 4, '190,215,255', 0.8 * k); c.fillStyle = '#f2f6ff'; c.beginPath(); c.arc(x, g.M * 0.12, r * k, 0, TAU); c.fill(); c.fillStyle = 'rgba(150,170,215,.5)'; [[-0.3, -0.2, 0.2], [0.25, 0.3, 0.26], [0.3, -0.35, 0.13]].forEach(function (z) { c.beginPath(); c.arc(x + z[0] * r, g.M * 0.12 + z[1] * r, z[2] * r * k, 0, TAU); c.fill(); });
      var gr = c.createLinearGradient(x - w, 0, x + w, 0); gr.addColorStop(0, 'rgba(170,205,255,0)'); gr.addColorStop(0.5, 'rgba(225,238,255,.75)'); gr.addColorStop(1, 'rgba(170,205,255,0)'); c.fillStyle = gr; c.beginPath(); c.moveTo(x - r, g.M * 0.14); c.lineTo(x + r, g.M * 0.14); c.lineTo(x + w, y1); c.lineTo(x - w, y1); c.fill();
      c.save(); c.translate(x, y1); c.scale(1, 0.26); glow(c, 0, 0, w * 1.5, '210,228,255', 0.9); ring(c, 0, 0, w, 8, 'rgba(235,244,255,.9)'); c.restore();
      P.forEach(function (a) { var q = (a[1] + t * a[3]) % 1; c.globalAlpha = f * Math.sin(q * Math.PI); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + a[0] * w * 0.8, y1 - q * (y1 - g.M * 0.18), a[2], 0, TAU); c.fill(); });
    };
  });
  /* Flammenkugel rollt durchs Bild */
  E.flamesphere = fx(2.3, 0.9, [['roll', 0], ['fire', 0.5], ['boom', 0.9, 1]], 12, function (g) {
    var P = many(60, function () { return [rnd(0, TAU), rnd(0.3, 1), rnd(0, 1)]; });
    return function (c, t, k, f) {
      var p = ease(t / g.hit), end = g.miss ? g.W * 1.2 : g.cx, x = -g.M * 0.2 + (end + g.M * 0.2) * p, y = g.cy + g.M * 0.12, R = g.M * 0.17; c.globalAlpha = f;
      for (var i = 1; i < 9; i++) if (p < 1) burst(c, x - i * R * 0.5, y + R * 0.7, R * (0.75 - i * 0.06), 0.35, '255,90,20');
      burst(c, x, y, R * 2.1, 0.9, '255,120,20'); c.save(); c.translate(x, y); c.rotate(x / R); c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fillStyle = '#ff7a1c'; c.fill(); c.clip(); P.forEach(function (a) { glow(c, Math.cos(a[0]) * R * a[1], Math.sin(a[0]) * R * a[1], R * 0.35, a[2] > 0.5 ? '255,240,150' : '200,30,0', 0.75); }); c.restore();
      var q = t - g.hit; if (q > 0 && !g.miss) P.forEach(function (a) { glow(c, x + Math.cos(a[0]) * R * (1 + q * 2.4 * a[1]), y + Math.sin(a[0]) * R * (1 + q * 2.4 * a[1]) - q * 90, R * 0.3 * (1 - q / 1.5), '255,170,60', 0.8 * f); });
    };
  });
  /* Göttliches Niederstrecken: Klinge aus Licht fährt herab */
  function lightblade(c, x, y, L, w, a) { c.save(); c.translate(x, y); c.rotate(a); glow(c, 0, -L * 0.45, L * 0.55, '255,225,130', 0.75); c.shadowColor = '#ffe28a'; c.shadowBlur = 30; poly(c, [[-w, -L * 0.12], [-w * 0.8, -L * 0.12], [-w * 0.55, -L], [0, -L * 1.12], [w * 0.55, -L], [w * 0.8, -L * 0.12], [w, -L * 0.12]], '#fffbe6', '#ffd45c', 5); poly(c, [[-w * 3, -L * 0.13], [w * 3, -L * 0.13], [w * 3, -L * 0.07], [-w * 3, -L * 0.07]], '#ffe9a8', '#d9a53c', 3); poly(c, [[-w * 0.5, -L * 0.07], [w * 0.5, -L * 0.07], [w * 0.5, L * 0.12], [-w * 0.5, L * 0.12]], '#d9b36c'); c.restore(); }
  E.smite = fx(2.2, 0.55, [['choir', 0], ['clang', 0.5, 1], ['boom', 0.55, 1]], 26, function (g) {
    var P = many(60, function () { return [rnd(0, TAU), rnd(150, 800), rnd(4, 11)]; });
    return function (c, t, k, f) {
      var p = Math.pow(clamp(t / g.hit), 3), x = g.cx + (g.miss ? g.M * 0.4 : 0), y = -g.M * 0.2 + (g.cy + g.M * 0.1 + g.M * 0.2) * p; c.globalAlpha = f; lightblade(c, x, y, g.M * 0.52, g.M * 0.03, Math.PI);
      var q = t - g.hit; if (q < 0 || g.miss) return; burst(c, x, g.cy + g.M * 0.1, g.M * 0.75 * (1 - q / 2), 0.9 * f, '255,225,120'); c.save(); c.translate(x, g.cy + g.M * 0.1); c.globalAlpha = f * (1 - clamp(q / 1.1)); for (var i = 0; i < 16; i++) { c.rotate(TAU / 16); var L = g.M * (i % 2 ? 0.4 : 0.75) * out3(q / 0.35); poly(c, [[-9, 0], [0, -L], [9, 0]], 'rgba(255,240,185,.85)'); } c.restore();
      P.forEach(function (a) { var z = 1 - q / 1.2; if (z > 0) { c.globalAlpha = z * f; c.fillStyle = '#ffeeb0'; c.beginPath(); c.arc(x + Math.cos(a[0]) * a[1] * q, g.cy + g.M * 0.1 + Math.sin(a[0]) * a[1] * q, a[2] * z, 0, TAU); c.fill(); } });
    };
  });
  E.spiritblade = fx(2.1, 0.75, [['magic', 0], ['whoosh', 0.5], ['clang', 0.75, 1]], 16, function (g) {
    return function (c, t, k, f) { var a = ease((t - 0.45) / 0.3), y = g.cy + g.M * 0.3; c.globalAlpha = f * k; var an = -0.9 + a * (g.miss ? 2.6 : 1.9); for (var i = 4; i >= 0; i--) { c.globalAlpha = f * k * (i ? 0.13 : 1); lightblade(c, g.cx - g.M * 0.22, y, g.M * 0.52, g.M * 0.028, an - i * 0.11 * (a > 0 && a < 1 ? 1 : 0)); } var q = t - g.hit; if (q > 0 && !g.miss) { burst(c, g.cx + g.M * 0.16, g.cy, g.M * 0.45 * (1 - q), 0.9, '255,230,140'); ring(c, g.cx + g.M * 0.16, g.cy, q * g.M * 0.8, 12 * (1 - q), 'rgba(255,240,190,.9)'); } };
  });
  /* Zeichen des Jägers, Verhexen: Fadenkreuz rastet ein */
  function mark(col, hex, hexed) { return fx(2, 0.8, [['tick', 0], ['bell', 0.8]], 0, function (g) {
    return function (c, t, k, f) { var q = ease(t / 0.8), R = g.M * (0.5 - 0.27 * q); c.globalAlpha = f; glow(c, g.cx, g.cy, R * 1.8, col, 0.35 + 0.3 * q); c.save(); c.translate(g.cx, g.cy); c.rotate((1 - q) * 3); ring(c, 0, 0, R, 8, hex); ring(c, 0, 0, R * 0.62, 4, hex); for (var i = 0; i < 4; i++) { c.rotate(TAU / 4); poly(c, [[-9, -R * 1.25], [9, -R * 1.25], [0, -R * 0.7]], hex); } if (hexed) { var p = many(5, function (n) { var a = n * 2 / 5 * TAU - TAU / 4; return [Math.cos(a) * R * 0.62, Math.sin(a) * R * 0.62]; }); poly(c, p, null, hex, 4); } c.restore(); var b = clamp((t - 0.8) / 0.4); if (b > 0) { ring(c, g.cx, g.cy, R * (1 + b * 1.4), 9 * (1 - b), hex); c.fillStyle = '#fff'; c.beginPath(); c.arc(g.cx, g.cy, g.M * 0.018, 0, TAU); c.fill(); } };
  }); }
  E.huntmark = mark('120,230,110', '#b6f59a'); E.hex = mark('200,60,220', '#eaa0ff', true);
  /* Eissturm und andere Hagelschauer */
  function rain(kind) { return fx(2.3, 0.55, [[kind === 'arrow' ? 'twang' : 'wind', 0], [kind === 'arrow' ? 'dart' : 'hail', 0.2]], kind === 'meteor' ? 30 : 12, function (g) {
    var n = kind === 'meteor' ? 11 : 70, P = many(n, function () { return [rnd(-0.1, 1.05), rnd(0.35, 0.92), rnd(0, 1.05), rnd(0.6, 1.3)]; });
    return function (c, t, k, f) { P.forEach(function (a) { var q = (t - a[2]) / 0.42; if (q < 0) return; var ex = a[0] * g.W, ey = a[1] * g.H, u = Math.min(1, q), x = ex - (1 - u) * g.H * 0.35, y = ey - (1 - u) * g.H * 1.05, s = a[3] * g.M / 700, land = (q - 1) * 0.42; c.globalAlpha = f * (land > 0 ? Math.max(0, 1 - land / 0.7) : 1); if (g.miss) c.globalAlpha *= 0.4; c.save(); c.translate(x, y); c.rotate(-0.32);
      if (kind === 'ice') poly(c, [[-8 * s, -34 * s], [8 * s, -34 * s], [0, 26 * s]], '#dff6ff', '#7fc8ee', 2); else if (kind === 'arrow') { c.strokeStyle = '#b98a52'; c.lineWidth = 5 * s; c.beginPath(); c.moveTo(0, -80 * s); c.lineTo(0, 0); c.stroke(); poly(c, [[-9 * s, -4], [9 * s, -4], [0, 22 * s]], '#dfe6ef'); poly(c, [[-9 * s, -92 * s], [0, -74 * s], [9 * s, -92 * s], [0, -62 * s]], '#c9473a'); } else { c.restore(); c.save(); c.translate(x, y); for (var i = 0; i < 7; i++) burst(c, -i * 16 * s, -i * 40 * s, (60 - i * 6) * s, 0.5, '255,120,30'); c.fillStyle = '#4a2a1c'; c.beginPath(); c.arc(0, 0, 30 * s, 0, TAU); c.fill(); }
      c.restore(); if (land > 0) { if (kind === 'meteor') { burst(c, ex, ey, g.M * 0.34 * out3(land / 0.35), 0.8 * Math.max(0, 1 - land), '255,130,30'); } else ring(c, ex, ey, 34 * s * out3(land / 0.3), 3, kind === 'ice' ? 'rgba(210,240,255,.9)' : 'rgba(240,225,190,.7)'); } }); };
  }); }
  E.icestorm = rain('ice'); E.arrowrain = rain('arrow'); E.meteor = rain('meteor');
  /* Wächtergeister kreisen */
  E.guardians = fx(2.8, 0.8, [['choir', 0], ['wind', 0.3]], 0, function (g) {
    return function (c, t, k, f) { var R = g.M * 0.36 * k; c.globalAlpha = f; c.save(); c.translate(g.cx, g.cy + g.M * 0.16); c.scale(1, 0.34); glow(c, 0, 0, R * 1.5, '255,235,160', 0.5); ring(c, 0, 0, R * 1.2, 7, 'rgba(255,240,190,.8)'); c.restore();
      many(7, function (i) { return i / 7 * TAU + t * 2.6; }).sort(function (a, b) { return Math.sin(a) - Math.sin(b); }).forEach(function (a) { var x = g.cx + Math.cos(a) * R * 1.2, y = g.cy + g.M * 0.1 + Math.sin(a) * R * 0.42, s = g.M * 0.1 * (0.8 + 0.25 * Math.sin(a)); glow(c, x, y, s * 1.9, '255,240,180', 0.6); c.globalAlpha = f * 0.9; c.fillStyle = '#fffae0'; c.beginPath(); c.arc(x, y - s * 0.5, s * 0.33, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x - s * 0.36, y - s * 0.1); c.quadraticCurveTo(x, y - s * 0.5, x + s * 0.36, y - s * 0.1); c.quadraticCurveTo(x + s * 0.1 - Math.cos(a + 1.57) * s, y + s * 0.6, x - Math.cos(a + 1.57) * s * 1.5, y + s * 0.95); c.fill(); }); };
  });
  E.tentacles = fx(2.4, 0.7, [['bubble', 0], ['dark', 0.2]], 14, function (g) {
    var V = many(9, function (i) { return [(i + 0.5) / 9 * g.W, rnd(0.5, 0.85), rnd(0, 6), rnd(0, 0.3)]; });
    return function (c, t, k, f) { c.globalAlpha = f; V.forEach(function (v) { var L = g.H * v[1] * ease((t - v[3]) / 0.7) * (g.miss ? 0.5 : 1), x = v[0], y = g.H + 20, a = -Math.PI / 2; for (var i = 0; i < 44; i++) { a += Math.sin(t * 5 + v[2] + i * 0.18) * 0.055 + (g.cx - x) * 0.00012; x += Math.cos(a) * L / 44; y += Math.sin(a) * L / 44; var r = g.M * 0.036 * (1 - i / 48) + 2; c.fillStyle = i % 2 ? '#1d1030' : '#26153f'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); if (i % 3 === 0) { c.fillStyle = 'rgba(190,120,220,.75)'; c.beginPath(); c.arc(x + Math.cos(a + 1.57) * r * 0.55, y + Math.sin(a + 1.57) * r * 0.55, r * 0.28, 0, TAU); c.fill(); } } }); };
  });

  /* ---------- Natürliche Waffen ---------- */
  E.claws = fx(1.4, 0.35, [['growl', 0], ['rip', 0.28]], 18, function (g) {
    return function (c, t, k, f) { var ox = g.miss ? g.M * 0.45 : 0; [-1.5, -0.5, 0.5, 1.5].forEach(function (i) { var p = ease((t - 0.2 - (i + 1.5) * 0.03) / 0.2); if (p <= 0) return; var x0 = g.cx + ox + i * g.M * 0.1 + g.M * 0.16, y0 = g.cy - g.M * 0.32, x1 = x0 - g.M * 0.3 * p, y1 = y0 + g.M * 0.62 * p, w = g.M * 0.024; c.globalAlpha = f; c.shadowColor = g.miss ? '#9fb4d8' : '#ff3b30'; c.shadowBlur = 24; var mx = (x0 + x1) / 2 - g.M * 0.05, my = (y0 + y1) / 2; c.fillStyle = g.miss ? '#b9c7e0' : '#e8323a'; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx - w, my, x1, y1); c.quadraticCurveTo(mx + w * 1.6, my, x0, y0); c.fill(); c.shadowBlur = 0; c.fillStyle = '#fff2ec'; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x1, y1); c.quadraticCurveTo(mx + w * 0.7, my, x0, y0); c.fill(); }); };
  });
  E.bite = fx(1.5, 0.42, [['growl', 0], ['chomp', 0.4]], 20, function (g) {
    return function (c, t, k, f) { var shut = ease((t - 0.22) / 0.2), open = g.M * 0.42 * (1 - shut * (g.miss ? 0.6 : 0.93)), R = g.M * 0.36, x = g.cx + (g.miss ? g.M * 0.3 : 0); c.globalAlpha = f * Math.min(1, t / 0.12);
      [-1, 1].forEach(function (s) { c.save(); c.translate(x, g.cy + s * open); c.scale(1, s); c.beginPath(); c.moveTo(-R * 1.15, 0); c.quadraticCurveTo(0, R * 0.35, R * 1.15, 0); c.quadraticCurveTo(R * 1.1, R * 0.75, 0, R * 0.95); c.quadraticCurveTo(-R * 1.1, R * 0.75, -R * 1.15, 0); c.fillStyle = '#7c1f2b'; c.fill(); c.strokeStyle = '#3a0d14'; c.lineWidth = 6; c.stroke(); for (var i = -4; i <= 4; i++) { var big = Math.abs(i) === 3, L = R * (big ? 0.62 : 0.32), tx = i * R * 0.235, b = R * 0.17 * (1 - i * i / 16); poly(c, [[tx - R * 0.1, b], [tx + R * 0.1, b], [tx, b - L]], '#fffaf0', '#c9bda0', 2); } c.restore(); });
      var q = t - g.hit; if (q > 0 && q < 0.5 && !g.miss) { ring(c, x, g.cy, g.M * 0.7 * out3(q / 0.5), 12 * (1 - q / 0.5), 'rgba(255,235,220,.9)'); } };
  });
  function impact(c, g, x, y, q) { if (q < 0 || q > 0.7) return; c.save(); c.translate(x, y); c.globalAlpha = 1 - q / 0.7; for (var i = 0; i < 12; i++) { c.rotate(TAU / 12); var a = g.M * 0.12 + q * g.M * 0.5, L = g.M * (i % 2 ? 0.1 : 0.2); poly(c, [[-8, -a], [8, -a], [0, -a - L]], i % 2 ? '#ffd45c' : '#fff'); } c.restore(); }
  E.fist = fx(1.3, 0.32, [['whoosh', 0], ['thud', 0.32, 1]], 22, function (g) {
    return function (c, t, k, f) { var p = Math.pow(clamp(t / g.hit), 2), back = ease((t - 0.45) / 0.5), s = g.M * (0.1 + 0.13 * p), x = -g.M * 0.2 + ((g.miss ? g.W * 1.1 : g.cx - s * 0.7) + g.M * 0.2) * p - (g.miss ? 0 : back * g.M * 0.12), y = g.cy + (1 - p) * g.M * 0.2; impact(c, g, g.cx, g.cy, g.miss ? -1 : t - g.hit); c.globalAlpha = f; c.save(); c.translate(x, y); c.fillStyle = '#6a4226'; c.fillRect(-s * 4, -s * 0.55, s * 3.2, s * 1.1); c.fillStyle = '#e0a877'; c.strokeStyle = '#5a3218'; c.lineWidth = 5; c.beginPath(); c.roundRect ? c.roundRect(-s, -s * 0.85, s * 1.7, s * 1.7, s * 0.4) : c.rect(-s, -s * 0.85, s * 1.7, s * 1.7); c.fill(); c.stroke(); for (var i = 0; i < 4; i++) { c.beginPath(); c.ellipse(s * 0.6, -s * 0.62 + i * s * 0.41, s * 0.34, s * 0.22, 0, 0, TAU); c.fill(); c.stroke(); } c.beginPath(); c.ellipse(-s * 0.05, s * 0.45, s * 0.6, s * 0.24, -0.25, 0, TAU); c.fill(); c.stroke(); c.restore(); };
  });
  E.hoof = fx(1.4, 0.4, [['roll', 0], ['thud', 0.4, 1], ['thud', 0.55, 1]], 24, function (g) {
    function hoof(c, x, y, s) { c.save(); c.translate(x, y); poly(c, [[-s * 0.45, -s * 3], [s * 0.45, -s * 3], [s * 0.5, -s * 0.5], [-s * 0.5, -s * 0.5]], '#7a4a2a', '#3c2312', 4); poly(c, [[-s * 0.55, -s * 0.6], [s * 0.55, -s * 0.6], [s * 0.85, s * 0.35], [-s * 0.85, s * 0.35]], '#2d2622', '#0e0b09', 4); c.strokeStyle = '#aab3c4'; c.lineWidth = s * 0.16; c.beginPath(); c.moveTo(-s * 0.82, s * 0.38); c.lineTo(s * 0.82, s * 0.38); c.stroke(); c.restore(); }
    return function (c, t, k, f) { [[-0.13, 0.4], [0.14, 0.55]].forEach(function (z) { var p = Math.pow(clamp((t - z[1] + 0.35) / 0.35), 3), x = g.cx + (z[0] + (g.miss ? 0.45 : 0)) * g.M, y = -g.M * 0.1 + (g.cy + g.M * 0.1) * p; c.globalAlpha = f; if (!g.miss) impact(c, g, x, g.cy + 20, t - z[1]); c.globalAlpha = f; hoof(c, x, y, g.M * 0.1); }); };
  });
  Object.keys(E).forEach(function (k) { window.WizFx.add(k, E[k]); });

  /* Zauber mit eigenem Effekt, Vorrang vor der Schadensart */
  var MAP = [[/^feuerball/, 'fireball'], [/verzögert.*feuer/, 'fireball'], [/schauriger strahl|unheimlicher strahl|mystischer strahl/, 'eldritch'], [/^feuerpfeil/, 'firebolt'], [/sengende[rn]? strahl/, 'scorch'], [/^kältestrahl/, 'frostray'], [/strahl der (übelkeit|krankheit)|giftstrahl/, 'sickray'],
    [/mondstrahl/, 'moonbeam'], [/flammenkugel|flammende sphäre/, 'flamesphere'], [/niederstrecken|heiliger schlag/, 'smite'], [/waffe des glaubens|spirituelle waffe|geisterwaffe|geistwaffe|geisterklinge/, 'spiritblade'],
    [/zeichen des jägers|jägermal|jagdbeute/, 'huntmark'], [/verhexen|^fluch$|verfluchen/, 'hex'], [/eissturm|eismesser/, 'icestorm'], [/pfeilhagel|dornenhagel|stachelhagel|hagel an|hagel aus/, 'arrowrain'], [/meteor/, 'meteor'], [/wächtergeister|schutzgeister/, 'guardians'], [/tentakel/, 'tentacles']];
  window.WizFx.spellExact = function (name) { var n = String(name).toLowerCase().trim(); for (var i = 0; i < MAP.length; i++) if (MAP[i][0].test(n)) return MAP[i][1]; return null; };
  var old = window.WizFx.weaponKind;
  window.WizFx.weaponKind = function (name, type) {
    var n = String(name).toLowerCase();
    if (/klaue|kralle|pranke|hauer/.test(n)) return 'claws'; if (/biss|schnabel|fang|stoßzahn/.test(n)) return 'bite'; if (/huf|trampel|stampf/.test(n)) return 'hoof'; if (/faust|fäuste|waffenlos|unbewaffnet|schlaghagel|ranke|tentakel|^hieb$|schwanz/.test(n) && !/schwert|feuer/.test(n)) return 'fist';
    return old(name, type);
  };
  window.WizFx.kinds = window.WizFx.kinds.concat(Object.keys(E));
})();
