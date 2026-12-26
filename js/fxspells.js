/* Eigene Effekte für Zauber ohne Schadensart (Schlaf, Hast, Festhalten, Teleport ...). Baut auf fx.js auf. */
(function () {
  'use strict';
  var K = window.WizFx.kit, TAU = Math.PI * 2, rnd = K.rnd, clamp = K.clamp, out3 = K.out3, glow = K.glow, poly = K.poly, S = K.SND, tone = K.tone, noise = K.noise;
  function many(n, f) { var a = []; for (var i = 0; i < n; i++) a.push(f(i)); return a; }
  function ease(x) { x = clamp(x); return x * x * (3 - 2 * x); }

  /* ---------- Klänge ---------- */
  S.lullaby = function (at) { [784, 659, 587, 523, 440].forEach(function (f, i) { tone(at + i * 0.28, f, f, 1.1, 0.13, 'sine', 0.05); }); };
  S.tick = function (at) { for (var i = 0; i < 12; i++) tone(at + 1.1 * Math.sqrt(i / 12), i % 2 ? 1500 : 1900, 1200, 0.04, 0.22, 'square'); };
  S.slowtick = function (at) { for (var i = 0; i < 4; i++) tone(at + 0.12 * i * (i + 2), i % 2 ? 420 : 560, 260, 0.22, 0.25, 'triangle'); };
  S.chain = function (at) { for (var i = 0; i < 14; i++) tone(at + i * 0.035, 1400 + Math.random() * 1600, 900, 0.07, 0.12, 'square'); tone(at + 0.5, 180, 70, 0.4, 0.6); noise(at + 0.5, 0.15, 0.5, 'highpass', 2000, 2000); };
  S.wind = function (at) { noise(at, 1.9, 0.7, 'bandpass', 350, 1300, 1.4, 0.6); };
  S.blink = function (at) { tone(at, 1800, 180, 0.4, 0.2, 'sine'); tone(at + 0.75, 180, 1900, 0.4, 0.2, 'sine'); };
  S.choir = function (at) { [262, 330, 392, 523].forEach(function (f) { tone(at, f, f * 1.003, 1.9, 0.12, 'triangle', 0.4); }); };
  S.scare = function (at) { [110, 116, 164].forEach(function (f) { tone(at, f, f * 0.8, 1.8, 0.2, 'sawtooth', 0.5); }); noise(at + 0.4, 1.2, 0.2, 'bandpass', 700, 300, 5, 0.4); };
  S.shatter = function (at) { noise(at, 0.35, 0.8, 'highpass', 2500, 5000); for (var i = 0; i < 14; i++) tone(at + Math.random() * 0.4, 2000 + Math.random() * 3000, 1200, 0.09, 0.1, 'triangle'); };
  S.water = function (at) { noise(at, 1.8, 0.5, 'lowpass', 400, 1400, 1, 0.5); S.bubble(at + 0.3); };
  S.grow = function (at) { for (var i = 0; i < 12; i++) noise(at + i * 0.09 + Math.random() * 0.05, 0.09, 0.4, 'bandpass', 500 + Math.random() * 900, 300, 6); };

  /* ---------- Bausteine ---------- */
  /* f(c, t, k, fade): k = Aufbau 0..1, fade = Ausblenden 1..0 */
  function fx(dur, hitAt, snd, make, shake) {
    return function (W, H, miss) {
      var g = { W: W, H: H, cx: W / 2, cy: H * 0.45, M: Math.min(W, H), miss: miss }, draw = make(g);
      return { dur: dur, hitAt: hitAt, shake: miss ? 0 : shake || 0,
        snd: function () { [].concat(snd).forEach(function (n, i) { K.sound(n, i * 0.35); }); if (miss) K.sound('miss', hitAt); },
        draw: function (c, t) { c.lineCap = 'round'; c.lineJoin = 'round'; draw(c, t, out3(t / 0.7), 1 - clamp((t - (dur - 0.55)) / 0.55)); } };
    };
  }
  /* Schlichte Gestalt mit Umhang, Mitte bei x/y, Höhe h */
  function figure(c, x, y, h, fill, stroke) {
    c.beginPath(); c.moveTo(x - h * 0.24, y + h * 0.5); c.quadraticCurveTo(x - h * 0.2, y - h * 0.12, x - h * 0.08, y - h * 0.2);
    c.arc(x, y - h * 0.33, h * 0.13, Math.PI * 0.72, Math.PI * 0.28); c.quadraticCurveTo(x + h * 0.2, y - h * 0.12, x + h * 0.24, y + h * 0.5); c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = Math.max(2, h * 0.012); c.stroke(); }
  }
  function link(c, x, y, a, s, flat, col) { c.save(); c.translate(x, y); c.rotate(a); c.strokeStyle = '#1c2233'; c.lineWidth = s * 0.52; c.beginPath(); c.ellipse(0, 0, s, flat ? s * 0.14 : s * 0.55, 0, 0, TAU); c.stroke(); c.strokeStyle = col; c.lineWidth = s * 0.3; c.stroke(); c.restore(); }
  function clock(c, x, y, r, hand, col, fade) {
    c.save(); c.translate(x, y); c.globalAlpha = fade; glow(c, 0, 0, r * 1.9, col, 0.4);
    c.strokeStyle = 'rgb(' + col + ')'; c.lineWidth = r * 0.06; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r * 0.88, 0, TAU); c.stroke();
    for (var i = 0; i < 12; i++) { var a = i / 12 * TAU; c.lineWidth = i % 3 ? 3 : 7; c.beginPath(); c.moveTo(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82); c.lineTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7); c.stroke(); }
    c.strokeStyle = '#fff'; [[hand, 0.68, 6], [hand / 12, 0.45, 10]].forEach(function (z) { c.lineWidth = z[2]; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.sin(z[0]) * r * z[1], -Math.cos(z[0]) * r * z[1]); c.stroke(); });
    c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 8, 0, TAU); c.fill(); c.restore();
  }
  function star(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); for (var i = 0; i < 8; i++) { var a = i / 8 * TAU, q = i % 2 ? r * 0.22 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); }
  function puff(c, x, y, r, col, a) { glow(c, x, y, r, col, a); }
  function rune(c, x, y, s, i) { var P = [[[0, -1, 0, 1], [0, -1, .6, -.4], [0, 0, .6, .5]], [[-.5, 1, -.5, -1], [-.5, -1, .5, 1], [.5, 1, .5, -1]], [[0, 1, 0, -1], [0, -1, -.6, -.3], [0, -1, .6, -.3]], [[-.5, -1, .5, 0], [.5, 0, -.5, 1]], [[-.5, -1, .5, 1], [.5, -1, -.5, 1]], [[-.4, 1, -.4, -1], [-.4, -1, .5, -.5], [.5, -.5, -.4, 0], [-.4, 0, .5, 1]]][i % 6]; c.beginPath(); P.forEach(function (q) { c.moveTo(x + q[0] * s, y + q[1] * s); c.lineTo(x + q[2] * s, y + q[3] * s); }); c.stroke(); }

  var E = {};
  /* Schlaf: Mond, Schlafsand, Lider fallen zu */
  E.sleep = fx(2.9, 1, 'lullaby', function (g) {
    var sand = many(130, function () { return [rnd(0, g.W), rnd(-0.6, 1), rnd(1.5, 4), rnd(0.2, 0.5), rnd(0, 6)]; });
    return function (c, t, k, f) {
      var close = g.miss ? 0.25 * Math.sin(clamp(t / 1.6) * Math.PI) : ease((t - 0.5) / 1.5) * 0.92, h = g.H * 0.52 * close;
      c.globalAlpha = f; var r = g.M * 0.17, x = g.cx, y = g.cy - 20 + (1 - k) * 80;
      glow(c, x, y, r * 2.6, '170,170,255', 0.55 * k);
      c.fillStyle = '#fff4c9'; c.beginPath(); c.arc(x, y, r, Math.PI * 0.35, Math.PI * 1.55); c.quadraticCurveTo(x - r * 0.75, y + r * 0.1, x + Math.cos(Math.PI * 0.35) * r, y + Math.sin(Math.PI * 0.35) * r); c.fill();
      sand.forEach(function (s) { var yy = (s[1] + t * s[3]) * g.H; c.fillStyle = 'rgba(255,220,130,.85)'; c.beginPath(); c.arc(s[0] + Math.sin(t * 2 + s[4]) * 24, yy, s[2], 0, TAU); c.fill(); });
      c.fillStyle = '#0b0a1c'; [-1, 1].forEach(function (s) { var b = s < 0 ? 0 : g.H; c.beginPath(); c.moveTo(-40, b - s * -40); c.lineTo(-40, b); c.lineTo(-40, b); c.quadraticCurveTo(g.cx, b - s * h * 2, g.W + 40, b); c.lineTo(g.W + 40, b + s * 60); c.lineTo(-40, b + s * 60); c.fill(); });
      c.fillStyle = '#dfe0ff'; for (var i = 0; i < 4; i++) { var q = t - 0.45 - i * 0.32; if (q < 0) continue; c.globalAlpha = f * clamp(1.5 - q); c.font = '800 ' + Math.round(34 + q * 46) + 'px Georgia,serif'; c.fillText('Z', x + r * 0.8 + q * 90 + Math.sin(q * 4) * 16, y - q * 100); }
      c.globalAlpha = 1;
    };
  });
  /* Hast: rasende Uhr und Nachbilder */
  E.haste = fx(2.1, 0.5, ['whoosh', 'tick'], function (g) {
    var L = many(60, function () { return [rnd(0, g.H), rnd(0, 1), rnd(1.6, 3.4), rnd(120, 420), rnd(1, 4)]; });
    return function (c, t, k, f) {
      c.globalAlpha = f; L.forEach(function (l) { var x = ((l[1] + t * l[2]) % 1.4 - 0.2) * g.W * 1.2, gr = c.createLinearGradient(x - l[3], 0, x, 0); gr.addColorStop(0, 'rgba(255,205,90,0)'); gr.addColorStop(1, 'rgba(255,240,190,.9)'); c.strokeStyle = gr; c.lineWidth = l[4]; c.beginPath(); c.moveTo(x - l[3], l[0]); c.lineTo(x, l[0]); c.stroke(); });
      clock(c, g.cx, g.cy, g.M * 0.24 * k, t * t * 16, '255,205,90', f * 0.75);
      var h = g.M * 0.42, x0 = -h + (g.W + 2 * h) * ease(t / 1.5);
      for (var i = 6; i >= 0; i--) { c.globalAlpha = f * (i ? 0.32 - i * 0.04 : 1); c.save(); c.translate(x0 - i * 58, g.cy + h * 0.2); c.transform(1, 0, -0.32, 1, 0, 0); figure(c, 0, 0, h, i ? '#ffcd5a' : '#fff3cf', '#7a5310'); c.restore(); }
      c.globalAlpha = 1;
    };
  });
  E.slow = fx(2.4, 0.6, 'slowtick', function (g) {
    return function (c, t, k, f) { var s = Math.floor(t * 2) + ease((t * 2 % 1) * 1.6); [3, 2, 1].forEach(function (i) { c.globalAlpha = f * 0.35; c.strokeStyle = '#8aa5d8'; c.lineWidth = 6; c.beginPath(); c.arc(g.cx, g.cy, g.M * (0.24 + ((t * 0.13 + i / 3) % 1) * 0.35), 0, TAU); c.stroke(); }); clock(c, g.cx, g.cy, g.M * 0.24 * k, s * 0.35, '138,165,216', f); };
  });
  /* Festhalten: Ketten schießen von allen Seiten heran */
  E.hold = fx(2.4, 0.55, ['whoosh', 'chain'], function (g) {
    var A = many(7, function (i) { return i / 7 * TAU + 0.3; }), R = Math.hypot(g.W, g.H) * 0.55, br = many(40, function () { return [rnd(0, TAU), rnd(120, 620), rnd(0, 6), rnd(-8, 8)]; });
    return function (c, t, k, f) {
      var h = g.M * 0.5, p = out3(t / 0.55), burst = g.miss && t > 0.8 ? t - 0.8 : 0;
      c.globalAlpha = f; glow(c, g.cx, g.cy, g.M * 0.5, '150,120,255', 0.35 * k);
      var jit = !g.miss && t > 0.6 && t < 1.7 ? rnd(-3, 3) : 0; figure(c, g.cx + jit, g.cy, h, '#39406a', '#aab4ff');
      if (!burst) A.forEach(function (a, i) {
        var n = 26, ex = g.cx + Math.cos(a) * h * 0.1, ey = g.cy + Math.sin(a) * h * 0.24 + h * 0.08, sx = g.cx + Math.cos(a) * R, sy = g.cy + Math.sin(a) * R, d = Math.atan2(ey - sy, ex - sx);
        for (var j = 0; j < n * p; j++) { var u = j / (n - 1), sag = Math.sin(u * Math.PI) * 26 * (1 - p); link(c, sx + (ex - sx) * u, sy + (ey - sy) * u + sag, d, g.M * 0.024, j % 2, i % 2 ? '#c9d2ee' : '#a99bff'); }
      });
      else br.forEach(function (b, i) { var d = 40 + b[1] * burst * 1.5; link(c, g.cx + Math.cos(b[0]) * d, g.cy + Math.sin(b[0]) * d + 500 * burst * burst, b[2] + b[3] * burst, g.M * 0.022, i % 2, '#c9d2ee'); });
      if (p >= 1 && !g.miss) { [-0.02, 0.12, 0.27].forEach(function (y) { for (var j = -4; j <= 4; j++) link(c, g.cx + j * h * 0.045 + jit, g.cy + h * y + (4 - Math.abs(j)) * 2, 0, g.M * 0.022, j % 2, '#dfe6ff'); }); glow(c, g.cx, g.cy + h * 0.12, g.M * 0.3, '220,210,255', 0.9 * clamp(1 - (t - 0.55) / 0.4)); }
      c.globalAlpha = 1;
    };
  }, 18);
  /* Magierhand */
  E.hand = fx(2.2, 0.5, 'magic', function (g) {
    var sp = many(26, function () { return [rnd(0, TAU), rnd(0.2, 0.5), rnd(2, 6), rnd(0, 3)]; });
    return function (c, t, k, f) {
      var s = g.M * 0.0022, curl = 0.5 + 0.5 * Math.sin(t * 5 - 1);
      c.save(); c.globalAlpha = f * k; c.translate(g.cx, g.cy + 40 + Math.sin(t * 3) * 14); c.rotate(-0.16 + Math.sin(t * 2) * 0.07); c.scale(s, s);
      glow(c, 0, -20, 260, '110,215,255', 0.55);
      function hand(w, col) { c.strokeStyle = c.fillStyle = col; c.beginPath(); c.ellipse(0, 50, 50 + w, 58 + w, 0, 0, TAU); c.fill(); [[-40, 12, -58, -92], [-14, 2, -20, -132], [14, 2, 18, -126], [40, 14, 54, -88], [-46, 62, -112, 14]].forEach(function (q, i) { c.lineWidth = 25 + 2 * w; var b = i === 4 ? 0 : curl * 0.35; c.beginPath(); c.moveTo(q[0], q[1]); c.quadraticCurveTo(q[2], (q[1] + q[3]) / 2, q[2] * (1 - b), q[3] + b * 100); c.stroke(); }); c.lineWidth = 56 + 2 * w; c.beginPath(); c.moveTo(0, 96); c.lineTo(0, 190); c.stroke(); }
      hand(9, '#e4faff'); hand(0, '#3f9fcc'); c.globalAlpha *= 0.55; hand(-7, '#8fe0ff'); c.restore();
      c.globalAlpha = f; sp.forEach(function (q) { var a = q[0] + t, r = g.M * q[1]; star(c, g.cx + Math.cos(a) * r, g.cy + Math.sin(a) * r, q[2] * (1.5 + Math.sin(t * 8 + q[3])), '#c8f4ff'); }); c.globalAlpha = 1;
    };
  });
  /* Unsichtbarkeit: die Gestalt löst sich in Punkte auf */
  E.vanish = fx(2.3, 0.8, 'choir', function (g) {
    var h = g.M * 0.6, P = many(420, function () { var y = rnd(-0.46, 0.5), w = y < -0.2 ? 0.12 : 0.09 + (y + 0.2) * 0.2; return [rnd(-w, w) * h, y * h, rnd(1.5, 4), rnd(0, 1), rnd(20, 160)]; });
    return function (c, t, k, f) {
      var q = clamp((t - 0.3) / 1.1), edge = -0.5 + q * 1.05; c.save(); c.globalAlpha = f; glow(c, g.cx, g.cy, h * 0.8, '160,220,255', 0.3 * f);
      c.save(); c.beginPath(); c.rect(g.cx - h, g.cy + edge * h, 2 * h, h * 1.2); c.clip(); figure(c, g.cx, g.cy, h, '#6f8fc4', '#dcecff'); c.restore();
      P.forEach(function (p) { var d = edge - p[1] / h; if (d < 0) return; var a = clamp(1 - d * 1.6); c.fillStyle = 'rgba(200,232,255,' + a + ')'; c.beginPath(); c.arc(g.cx + p[0] + d * p[4] * 2.4, g.cy + p[1] - d * p[4], p[2], 0, TAU); c.fill(); });
      c.setLineDash([6, 12]); c.globalAlpha = f * q * 0.5; figure(c, g.cx, g.cy, h, null, '#dcecff'); c.restore();
    };
  });
  /* Nebelschritt, Dimensionstür: hier verschwinden, dort erscheinen */
  E.blink = fx(2.1, 0.9, 'blink', function (g) {
    var m = many(46, function (i) { return [i % 2, rnd(0, TAU), rnd(0.1, 1), rnd(40, 110)]; });
    return function (c, t, k, f) {
      var h = g.M * 0.42, xs = [g.cx - g.W * 0.24, g.cx + g.W * 0.24], open = [Math.sin(clamp(t / 1) * Math.PI), Math.sin(clamp((t - 0.65) / 1.25) * Math.PI)];
      [0, 1].forEach(function (i) {
        c.save(); c.translate(xs[i], g.cy); c.scale(Math.max(0.01, open[i] * 0.52), 1); glow(c, 0, 0, h * 0.95, '170,190,255', 0.8 * open[i]);
        for (var r = 0; r < 4; r++) { c.strokeStyle = ['#fff', '#cfd9ff', '#9aa8ff', '#6d74d8'][r]; c.lineWidth = 7 - r; c.beginPath(); c.ellipse(0, 0, h * (0.66 - r * 0.09), h * (0.66 - r * 0.09), 0, t * 5 + r, t * 5 + r + 5.2); c.stroke(); } c.restore();
      });
      var a = 1 - ease((t - 0.25) / 0.45), b = ease((t - 0.95) / 0.35);
      [[0, a], [1, b]].forEach(function (z) { if (z[1] <= 0) return; c.save(); c.globalAlpha = z[1] * f; c.translate(xs[z[0]], g.cy + h * 0.1); c.scale(0.3 + 0.7 * z[1], 1); figure(c, 0, 0, h, '#d5dcff', '#5e68b8'); c.restore(); });
      m.forEach(function (p) { var o = open[p[0]]; puff(c, xs[p[0]] + Math.cos(p[1] + t) * h * 0.7 * p[2], g.cy + Math.sin(p[1] + t) * h * 0.7 * p[2], p[3], '215,222,245', 0.16 * o); });
    };
  });
  E.wind = fx(2.2, 0.5, 'wind', function (g) {
    var L = many(30, function () { return [rnd(0.05, 0.95) * g.H, rnd(0, 1), rnd(0.8, 1.5), rnd(20, 60), rnd(2, 7), rnd(0, 6)]; }), B = many(26, function () { return [rnd(0, g.H), rnd(0, 1), rnd(0.8, 1.5), rnd(0, 6), rnd(9, 18)]; });
    return function (c, t, k, f) {
      L.forEach(function (l) { var x = ((l[1] + t * l[2]) % 1.5 - 0.35) * g.W * 1.1; c.globalAlpha = f * 0.75; c.strokeStyle = '#dcefff'; c.lineWidth = l[4]; c.beginPath(); for (var i = 0; i <= 14; i++) c.lineTo(x + i * g.W * 0.02, l[0] + Math.sin(i * 0.45 + l[5] + t * 3) * l[3] * 0.4); var ex = x + 14 * g.W * 0.02, ey = l[0] + Math.sin(6.3 + l[5] + t * 3) * l[3] * 0.4; c.arc(ex, ey - l[3] * 0.4, l[3] * 0.4, Math.PI / 2, -Math.PI * 0.9, true); c.stroke(); });
      c.globalAlpha = f; B.forEach(function (b, i) { var x = ((b[1] + t * b[2]) % 1.3 - 0.15) * g.W; c.save(); c.translate(x, b[0] + Math.sin(t * 5 + b[3]) * 40); c.rotate(t * 7 + b[3]); c.fillStyle = ['#8fb34a', '#c98f3c', '#6f9440'][i % 3]; c.beginPath(); c.ellipse(0, 0, b[4], b[4] * 0.4, 0, 0, TAU); c.fill(); c.restore(); }); c.globalAlpha = 1;
    };
  }, 12);
  E.light = fx(2.1, 0.4, 'choir', function (g) {
    var o = many(5, function (i) { return i / 5 * TAU; });
    return function (c, t, k, f) {
      c.save(); c.globalAlpha = f; c.translate(g.cx, g.cy); glow(c, 0, 0, g.M * 0.75 * k, '255,240,180', 0.85);
      c.rotate(t * 0.35); for (var i = 0; i < 18; i++) { c.rotate(TAU / 18); c.fillStyle = 'rgba(255,240,180,' + (0.18 + 0.14 * Math.sin(t * 6 + i * 2)) + ')'; poly(c, [[-9, -g.M * 0.1], [9, -g.M * 0.1], [26, -g.M * (0.42 + 0.1 * (i % 2)) * k], [-26, -g.M * (0.42 + 0.1 * (i % 2)) * k]], c.fillStyle); }
      c.fillStyle = '#fffdf0'; c.beginPath(); c.arc(0, 0, g.M * 0.085 * k, 0, TAU); c.fill();
      o.forEach(function (a, i) { var r = g.M * 0.3 * k, x = Math.cos(a + t * 1.6) * r, y = Math.sin(a + t * 1.6) * r; glow(c, x, y, 60, ['255,210,120', '150,220,255', '200,255,170'][i % 3], 0.9); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 9, 0, TAU); c.fill(); }); c.restore();
    };
  });
  E.fly = fx(2.4, 0.6, ['whoosh', 'choir'], function (g) {
    var F = many(24, function (i) { return [rnd(0, g.W), rnd(0, 1), rnd(0.35, 0.8), rnd(0, 6), rnd(24, 52)]; });
    function wing(c, s, a, h) { for (var i = 0; i < 9; i++) { var q = i / 8, an = -0.15 - q * 1.25 + a, L = h * (0.95 - q * 0.45); c.save(); c.scale(s, 1); c.rotate(an); c.fillStyle = i % 2 ? '#e8efff' : '#ffffff'; c.strokeStyle = '#90a4d6'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(L * 0.6, -h * 0.13, L, 0); c.quadraticCurveTo(L * 0.6, h * 0.09, 0, h * 0.03); c.fill(); c.stroke(); c.restore(); } }
    return function (c, t, k, f) {
      c.globalAlpha = f; F.forEach(function (p) { var y = (1.15 - (p[1] + t * p[2]) % 1.3) * g.H; c.save(); c.translate(p[0] + Math.sin(t * 3 + p[3]) * 40, y); c.rotate(Math.sin(t * 3 + p[3])); c.fillStyle = '#eef3ff'; c.beginPath(); c.ellipse(0, 0, p[4], p[4] * 0.24, 0, 0, TAU); c.fill(); c.strokeStyle = '#9fb0da'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-p[4] * 1.3, 0); c.lineTo(p[4], 0); c.stroke(); c.restore(); });
      var h = g.M * 0.44, y = g.cy + g.H * 0.25 * (1 - ease(t / 1.4)); glow(c, g.cx, y, h * 1.3, '190,215,255', 0.45 * k);
      c.save(); c.translate(g.cx, y - h * 0.05); var a = Math.sin(t * 7) * 0.32; wing(c, 1, a, h * k); wing(c, -1, a, h * k); c.restore(); figure(c, g.cx, y, h * 0.9, '#5f77b8', '#e6eeff'); c.globalAlpha = 1;
    };
  });
  E.bless = fx(2.3, 0.6, 'choir', function (g) {
    var d = many(80, function () { return [rnd(-1, 1), rnd(0, 1), rnd(0.15, 0.4), rnd(3, 9), rnd(0, 6)]; });
    return function (c, t, k, f) {
      c.globalAlpha = f; for (var i = -4; i <= 4; i++) { var x = g.cx + i * g.M * 0.07, x2 = g.cx + i * g.M * 0.16; poly(c, [[x - 10, -30], [x + 10, -30], [x2 + 42, g.H], [x2 - 42, g.H]], 'rgba(255,225,130,' + (0.13 + 0.1 * Math.sin(t * 3 + i * 1.7)) * k + ')'); }
      glow(c, g.cx, g.cy, g.M * 0.5, '255,220,120', 0.55 * k); figure(c, g.cx, g.cy + 20, g.M * 0.42, '#8a6a2a', '#ffeeb8');
      c.strokeStyle = '#fff0b0'; c.lineWidth = 7; c.shadowColor = '#ffd860'; c.shadowBlur = 24; c.beginPath(); c.ellipse(g.cx, g.cy + 20 - g.M * 0.23, g.M * 0.085 * k, g.M * 0.022 * k, 0, 0, TAU); c.stroke(); c.shadowBlur = 0;
      d.forEach(function (p) { star(c, g.cx + p[0] * g.M * 0.45, ((p[1] + t * p[2]) % 1) * g.H, p[3] * (1 + 0.5 * Math.sin(t * 9 + p[4])), '#fff3c4'); }); c.globalAlpha = 1;
    };
  });
  /* Magie entdecken, Hellsehen: ein Auge öffnet sich und schaut sich um */
  E.eye = fx(2.5, 0.6, ['psy', 'magic'], function (g) {
    return function (c, t, k, f) {
      var w = g.M * 0.42, o = ease(t / 0.6) * (1 - ease((t - 2.05) / 0.35)) * (1 - 0.95 * Math.max(0, 1 - Math.abs(t - 1.35) / 0.1)), h = w * 0.62 * o, look = Math.sin(clamp((t - 0.6) / 1.3) * TAU) * w * 0.24;
      c.save(); c.translate(g.cx, g.cy); c.globalAlpha = f; glow(c, 0, 0, w * 1.7, '150,110,255', 0.5 * k);
      for (var i = 0; i < 3; i++) { var q = (t * 0.55 + i / 3) % 1; c.strokeStyle = 'rgba(200,175,255,' + (1 - q) * 0.7 + ')'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, w * (0.9 + q * 1.3), 0, TAU); c.stroke(); }
      function lid() { c.beginPath(); c.moveTo(-w, 0); c.quadraticCurveTo(0, -h * 2, w, 0); c.quadraticCurveTo(0, h * 2, -w, 0); c.closePath(); }
      c.save(); lid(); c.fillStyle = '#f4efff'; c.fill(); c.clip(); var r = w * 0.4, ig = c.createRadialGradient(look, 0, r * 0.2, look, 0, r); ig.addColorStop(0, '#ffe28a'); ig.addColorStop(0.5, '#a45cf0'); ig.addColorStop(1, '#3a1780'); c.fillStyle = ig; c.beginPath(); c.arc(look, 0, r, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(255,230,170,.5)'; c.lineWidth = 2; for (var a = 0; a < 28; a++) { c.beginPath(); c.moveTo(look + Math.cos(a * TAU / 28) * r * 0.45, Math.sin(a * TAU / 28) * r * 0.45); c.lineTo(look + Math.cos(a * TAU / 28) * r * 0.9, Math.sin(a * TAU / 28) * r * 0.9); c.stroke(); }
      c.fillStyle = '#0b0518'; c.beginPath(); c.ellipse(look, 0, r * 0.17, r * 0.42, 0, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(look - r * 0.3, -r * 0.34, r * 0.12, 0, TAU); c.fill(); c.restore();
      lid(); c.strokeStyle = '#d9b36c'; c.lineWidth = 8; c.stroke(); c.strokeStyle = '#e8dcff'; c.lineWidth = 3; for (var j = 0; j < 9; j++) rune(c, Math.cos(-j / 8 * Math.PI) * w * 1.2, Math.sin(-j / 8 * Math.PI) * w * 0.95, 13, j); c.restore();
    };
  });
  E.morph = fx(2.4, 0.9, ['bubble', 'magic'], function (g) {
    var h = g.M * 0.5;
    /* Wolfskopf von vorn */
    function wolf(c, s) {
      function half(p, col) { [-1, 1].forEach(function (m) { poly(c, p.map(function (q) { return [q[0] * s * m, q[1] * s]; }), col, '#e2fff0', 3); }); }
      half([[0, -.3], [.16, -.34], [.34, -.66], [.42, -.2], [.5, .08], [.34, .2], [.2, .42], [0, .56]], '#2f7a56'); half([[.22, -.34], [.33, -.55], [.36, -.24]], '#17402e');
      half([[.36, .04], [.5, .08], [.34, .2], [.2, .42], [0, .56], [.1, .2]], '#8fd9b2'); half([[0, -.12], [.09, .1], [.13, .34], [0, .5]], '#4fa67c'); poly(c, [[-.1 * s, .32 * s], [.1 * s, .32 * s], [0, .46 * s]], '#0c1f17');
      [-1, 1].forEach(function (m) { glow(c, m * .19 * s, -.02 * s, .16 * s, '255,220,90', .8); poly(c, [[m * .1 * s, .03 * s], [m * .28 * s, -.09 * s], [m * .25 * s, .03 * s]], '#ffe27a'); });
    }
    return function (c, t, k, f) {
      var q = ease((t - 0.6) / 0.7); c.globalAlpha = f; glow(c, g.cx, g.cy, h * 1.2, '120,230,170', 0.4 + 0.5 * Math.sin(q * Math.PI));
      c.strokeStyle = '#a8f5c8'; for (var i = 0; i < 5; i++) { c.lineWidth = 6 - i; c.beginPath(); for (var j = 0; j < 50; j++) { var a = j * 0.16 + i * TAU / 5 + t * 5, r = j / 50 * h * (1.15 - 0.4 * Math.sin(q * Math.PI)); c.lineTo(g.cx + Math.cos(a) * r, g.cy + Math.sin(a) * r); } c.globalAlpha = f * 0.45; c.stroke(); }
      c.save(); c.translate(g.cx, g.cy); var wob = Math.sin(q * Math.PI) * 0.35; c.scale(1 + wob * Math.sin(t * 24), 1 - wob * Math.sin(t * 24)); c.lineWidth = 4; c.strokeStyle = '#e2fff0'; c.globalAlpha = f * (1 - q); figure(c, 0, 0, h, '#2f7a56', '#e2fff0'); c.globalAlpha = f * q; wolf(c, h * 0.8); c.restore(); c.globalAlpha = 1;
    };
  });
  E.web = fx(2.3, 0.45, ['whoosh', 'grow'], function (g) {
    var A = many(15, function (i) { return i / 15 * TAU + rnd(-0.09, 0.09); }), R = Math.hypot(g.W, g.H) * 0.56;
    return function (c, t, k, f) { var p = out3(t / 0.6); c.globalAlpha = f * (g.miss ? 0.5 : 1); c.strokeStyle = '#eef2ff'; c.shadowColor = '#fff'; c.shadowBlur = 8; c.lineWidth = 4; A.forEach(function (a) { c.beginPath(); c.moveTo(g.cx, g.cy); c.lineTo(g.cx + Math.cos(a) * R * p, g.cy + Math.sin(a) * R * p); c.stroke(); }); c.lineWidth = 2.5; for (var r = 1; r <= 11; r++) { var q = r / 11 * R; if (q > R * p) break; c.beginPath(); A.forEach(function (a, i) { var b = A[(i + 1) % 15] + (i === 14 ? TAU : 0), m = (a + b) / 2; if (!i) c.moveTo(g.cx + Math.cos(a) * q, g.cy + Math.sin(a) * q); c.quadraticCurveTo(g.cx + Math.cos(m) * q * 0.82, g.cy + Math.sin(m) * q * 0.82, g.cx + Math.cos(b) * q, g.cy + Math.sin(b) * q); }); c.stroke(); } c.shadowBlur = 0; c.globalAlpha = 1; };
  });
  function cloud(col, snd, dark) { return fx(2.5, 0.6, snd, function (g) {
    var P = many(70, function () { return [rnd(-0.1, 1.1) * g.W, rnd(-0.05, 1.05) * g.H, rnd(0.16, 0.36) * g.M, rnd(-50, 50), rnd(0, 0.5)]; });
    return function (c, t, k, f) { P.forEach(function (p, i) { var q = out3((t - p[4]) / 1); if (q > 0) puff(c, p[0] + p[3] * t, p[1], p[2] * (0.5 + q), col[i % col.length], (dark ? 0.75 : 0.42) * q * f); }); };
  }); }
  E.fog = cloud(['215,222,235', '180,190,210'], 'wind'); E.stink = cloud(['170,190,60', '110,140,40', '200,200,110'], 'bubble'); E.darkness = cloud(['5,3,14', '30,12,52', '8,5,20'], 'dark', true);
  E.fear = fx(2.5, 0.8, 'scare', function (g) {
    var A = many(17, function () { return [rnd(0.05, 0.95) * g.W, rnd(0.08, 0.82) * g.H, rnd(12, 30), rnd(0, 1.1)]; });
    function eyes(c, x, y, s, o) { [-1, 1].forEach(function (m) { glow(c, x + m * s * 1.5, y, s * 2.6, '255,40,30', 0.6 * o); poly(c, [[x + m * s * 0.5, y + s * 0.35 * o], [x + m * s * 2.5, y - s * 0.9 * o], [x + m * s * 2.1, y + s * 0.45 * o]], '#ffd23f'); c.fillStyle = '#200'; c.fillRect(x + m * s * 1.65 - s * 0.1, y - s * 0.4 * o, s * 0.2, s * 0.75 * o); }); }
    return function (c, t, k, f) { c.fillStyle = 'rgba(4,0,8,' + 0.65 * k * f + ')'; c.fillRect(-40, -40, g.W + 80, g.H + 80); c.globalAlpha = f; A.forEach(function (a) { var q = t - a[3]; if (q > 0) eyes(c, a[0], a[1], a[2], clamp(q * 5) * (Math.sin(q * 3 + a[2]) > 0.96 ? 0.1 : 1)); }); var b = ease((t - 0.7) / 0.35); if (b > 0) { var s = g.M * 0.1 * (0.6 + 0.4 * b); eyes(c, g.cx, g.cy - s, s, b); c.fillStyle = '#ffd9b0'; for (var i = -5; i <= 5; i++) { var y = g.cy + s * 1.7 - Math.abs(i) * s * 0.14; poly(c, [[g.cx + (i - 0.5) * s * 0.55, y], [g.cx + (i + 0.5) * s * 0.55, y], [g.cx + i * s * 0.55, y + s * (0.9 - Math.abs(i) * 0.1) * b]], '#ffe9cf'); } } c.globalAlpha = 1; };
  }, 14);
  E.charm = fx(2.4, 0.7, ['psy', 'bell'], function (g) {
    var P = many(26, function () { return [rnd(0, TAU), rnd(0.15, 0.55), rnd(10, 30), rnd(0, 1)]; });
    function heart(c, x, y, s, a) { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, s); c.bezierCurveTo(-s * 1.7, -s * 0.3, -s * 0.7, -s * 1.3, 0, -s * 0.45); c.bezierCurveTo(s * 0.7, -s * 1.3, s * 1.7, -s * 0.3, 0, s); c.fill(); c.restore(); }
    return function (c, t, k, f) { c.globalAlpha = f; glow(c, g.cx, g.cy, g.M * 0.6, '255,110,190', 0.45 * k); c.strokeStyle = 'rgba(255,170,220,.7)'; for (var i = 0; i < 3; i++) { c.lineWidth = 9; c.beginPath(); for (var j = 0; j < 90; j++) { var a = j * 0.15 + i * TAU / 3 - t * 4, r = j / 90 * g.M * 0.42 * k; c.lineTo(g.cx + Math.cos(a) * r, g.cy + Math.sin(a) * r); } c.stroke(); } P.forEach(function (p) { var q = (p[3] + t * 0.5) % 1; c.globalAlpha = f * (1 - q); c.fillStyle = '#ff8ccb'; heart(c, g.cx + Math.cos(p[0]) * g.M * p[1], g.cy + g.M * 0.2 - q * g.M * 0.6, p[2], Math.sin(t * 3 + p[0]) * 0.4); }); c.globalAlpha = f; c.fillStyle = '#ff4fa3'; c.shadowColor = '#ffc0e2'; c.shadowBlur = 26; heart(c, g.cx, g.cy, g.M * 0.1 * k * (1 + 0.12 * Math.sin(t * 11)), 0); c.shadowBlur = 0; c.globalAlpha = 1; };
  });
  E.vines = fx(2.4, 0.8, 'grow', function (g) {
    var V = many(13, function (i) { var x = (i + 0.5) / 13 * g.W, y = g.H + 20, a = -Math.PI / 2, p = [[x, y]]; for (var j = 0; j < 34; j++) { a += rnd(-0.32, 0.32) + (-Math.PI / 2 - a) * 0.12; x += Math.cos(a) * g.H * 0.026; y += Math.sin(a) * g.H * 0.026; p.push([x, y, a]); } return p; });
    return function (c, t, k, f) { c.globalAlpha = f; V.forEach(function (p, v) { var n = Math.floor(ease((t - v % 4 * 0.09) / 1.2) * 34); if (n < 1) return; [['#123a17', 19], ['#3f8a35', 12], ['#8fd05a', 3]].forEach(function (s) { c.strokeStyle = s[0]; c.lineWidth = s[1]; c.beginPath(); for (var j = 0; j <= n; j++) c.lineTo(p[j][0], p[j][1]); c.stroke(); }); for (var j = 3; j < n; j += 3) { var s = j % 2 ? 1 : -1, z = clamp((n - j) / 5); c.save(); c.translate(p[j][0], p[j][1]); c.rotate(p[j][2] + s * 1.1); c.fillStyle = j % 4 ? '#5fae3e' : '#87cf52'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(24 * z, -18 * z, 50 * z, 0); c.quadraticCurveTo(24 * z, 18 * z, 0, 0); c.fill(); c.restore(); } }); c.globalAlpha = 1; };
  });
  /* Gegenzauber, Magie bannen: Runenkreis zerspringt */
  E.counter = fx(2.2, 0.75, ['magic', 'shatter'], function (g) {
    var R = g.M * 0.3, P = many(54, function (i) { var a = i / 54 * TAU; return [a, rnd(0.75, 1.05), rnd(180, 620), rnd(-9, 9), rnd(12, 38)]; });
    return function (c, t, k, f) { c.save(); c.translate(g.cx, g.cy); c.globalAlpha = f; glow(c, 0, 0, R * 1.7, '143,120,255', 0.4 * k); var q = t - 0.75; if (q < 0) { c.strokeStyle = '#c9b8ff'; c.lineWidth = 5; [1, 0.8].forEach(function (s) { c.beginPath(); c.arc(0, 0, R * s * k, 0, TAU); c.stroke(); }); c.lineWidth = 3; for (var i = 0; i < 14; i++) { var a = i / 14 * TAU + t; rune(c, Math.cos(a) * R * 0.9 * k, Math.sin(a) * R * 0.9 * k, 12, i); } if (t > 0.5) { c.strokeStyle = '#fff'; c.lineWidth = 9; c.beginPath(); c.moveTo(-R * 1.5, R * 1.1); var z = (t - 0.5) / 0.25; c.lineTo(-R * 1.5 + R * 3 * z, R * 1.1 - R * 2.2 * z); c.stroke(); } } else { glow(c, 0, 0, R * 2.2, '255,255,255', clamp(1 - q * 3)); P.forEach(function (p) { var d = R * p[1] + p[2] * q; c.save(); c.translate(Math.cos(p[0]) * d, Math.sin(p[0]) * d + 380 * q * q); c.rotate(p[3] * q + p[0]); c.globalAlpha = f * clamp(1.3 - q); poly(c, [[-p[4], -6], [p[4] * 0.7, -p[4] * 0.4], [p[4] * 0.3, p[4] * 0.5]], '#a68cff', '#efe8ff', 2); c.restore(); }); } c.restore(); };
  }, 14);
  /* Ausbessern: der Riss schließt sich mit goldenen Nähten */
  E.mend = fx(2.3, 1.2, ['magic', 'heal'], function (g) {
    var s = g.M * 0.3, Z = [[0, -1.02], [0.12, -0.6], [-0.1, -0.25], [0.14, 0.12], [-0.06, 0.5], [0.05, 0.98]];
    return function (c, t, k, f) { var gap = (1 - ease((t - 0.35) / 0.8)) * s * 0.3; c.save(); c.translate(g.cx, g.cy); c.globalAlpha = f * k; glow(c, 0, 0, s * 1.8, '255,215,120', 0.4);
      [-1, 1].forEach(function (m) { c.save(); c.translate(m * gap, 0); c.rotate(m * gap * 0.0016); c.beginPath(); Z.forEach(function (z) { c.lineTo(z[0] * s, z[1] * s); }); c.lineTo(m * s * 0.45, s * 0.72); c.quadraticCurveTo(m * s * 0.85, s * 0.3, m * s * 0.85, -s * 0.2); c.lineTo(m * s * 0.85, -s * 0.8); c.closePath(); c.fillStyle = m < 0 ? '#5a76b8' : '#46619f'; c.fill(); c.strokeStyle = '#d9b36c'; c.lineWidth = 7; c.stroke(); c.restore(); });
      var q = clamp((t - 1) / 0.6); c.strokeStyle = '#ffe9a8'; c.shadowColor = '#ffd45c'; c.shadowBlur = 22; c.lineWidth = 6; if (q > 0) { c.beginPath(); Z.slice(0, 1 + Math.ceil(q * 5)).forEach(function (z) { c.lineTo(z[0] * s, z[1] * s); }); c.stroke(); for (var i = 0; i < Math.floor(q * 9); i++) { var y = (-0.85 + i * 0.21) * s; c.beginPath(); c.moveTo(-s * 0.13, y - 9); c.lineTo(s * 0.15, y + 9); c.stroke(); } } c.restore(); };
  });
  E.trick = fx(2.1, 0.45, ['whoosh', 'bell'], function (g) {
    var P = many(110, function (i) { var a = rnd(-2.7, -0.45); return [Math.cos(a) * rnd(200, 900), Math.sin(a) * rnd(400, 1050), rnd(0, 6), rnd(-9, 9), ['#ff6f91', '#ffd45c', '#6fd3ff', '#9be15d', '#c58bff'][i % 5], rnd(8, 17), i % 4]; });
    return function (c, t, k, f) { var y0 = g.cy + g.M * 0.16, q = t - 0.35; c.globalAlpha = f; if (q > 0) P.forEach(function (p) { c.save(); c.translate(g.cx + p[0] * q, y0 - 60 + p[1] * q + 620 * q * q); c.rotate(p[2] + p[3] * q); if (p[6]) { c.fillStyle = p[4]; c.fillRect(-p[5], -p[5] * 0.4, p[5] * 2, p[5] * 0.8); } else star(c, 0, 0, p[5] * 1.6, '#fff6cf'); c.restore(); }); var s = g.M * 0.17, j = q > 0 && q < 0.2 ? -24 * Math.sin(q / 0.2 * Math.PI) : 0; c.save(); c.translate(g.cx, y0 + j + (1 - k) * 200); c.fillStyle = '#171a2b'; c.strokeStyle = '#d9b36c'; c.lineWidth = 4; poly(c, [[-s * 0.62, 0], [s * 0.62, 0], [s * 0.5, s * 1.15], [-s * 0.5, s * 1.15]], '#20243c', '#d9b36c', 4); poly(c, [[-s * 0.61, s * 0.12], [s * 0.61, s * 0.12], [s * 0.585, s * 0.36], [-s * 0.585, s * 0.36]], '#b8392f'); c.fillStyle = '#0b0d18'; c.beginPath(); c.ellipse(0, 0, s, s * 0.2, 0, 0, TAU); c.fill(); c.stroke(); c.restore(); c.globalAlpha = 1; };
  });
  /* Sprachen verstehen, Verständigung: Runen werden zu Buchstaben */
  E.speak = fx(2.6, 0.9, ['psy', 'bell'], function (g) {
    var N = 13, T = 'VERSTANDEN!!!'.slice(0, 11), X = many(11, function (i) { return [g.cx + (i - 5) * g.M * 0.085, rnd(0, 6)]; });
    return function (c, t, k, f) { c.globalAlpha = f * k; glow(c, g.cx, g.cy, g.M * 0.7, '255,220,140', 0.32); c.textAlign = 'center'; c.textBaseline = 'middle'; X.forEach(function (x, i) { var q = clamp((t - 0.55 - i * 0.07) / 0.3), y = g.cy + Math.sin(t * 3 + x[1]) * 14 * (1 - q), s = g.M * 0.036; c.save(); c.translate(x[0], y); c.scale(Math.abs(Math.cos(q * Math.PI)) + 0.02, 1); c.shadowColor = '#ffd98a'; c.shadowBlur = 20; if (q < 0.5) { c.strokeStyle = '#9fd8ff'; c.lineWidth = 5; rune(c, 0, 0, s, i * 5 + 1); } else { c.fillStyle = '#fff1c9'; c.font = '700 ' + Math.round(s * 2.4) + 'px Georgia,serif'; c.fillText(T[i], 0, 0); } c.restore(); }); c.globalAlpha = 1; };
  });
  E.disc = fx(2.3, 0.6, ['magic', 'whoosh'], function (g) {
    return function (c, t, k, f) { var w = g.M * 0.36 * k, y = g.cy + g.M * 0.12 + Math.sin(t * 3) * 14; c.save(); c.globalAlpha = f; glow(c, g.cx, y + 30, w * 1.3, '120,210,255', 0.55); c.translate(g.cx, y); [[0, 26, '#2a6f99'], [0, 12, '#5fc0ea'], [0, 0, '#c9f1ff']].forEach(function (z, i) { c.globalAlpha = f * (0.55 + i * 0.15); c.fillStyle = z[2]; c.beginPath(); c.ellipse(0, z[1], w, w * 0.24, 0, 0, TAU); c.fill(); }); c.strokeStyle = '#fff'; c.lineWidth = 3; for (var i = 0; i < 3; i++) { c.beginPath(); c.ellipse(0, 0, w * (0.4 + i * 0.25), w * 0.24 * (0.4 + i * 0.25), 0, t * 3 + i, t * 3 + i + 4); c.stroke(); } var s = w * 0.36, d = -g.H * 0.4 * (1 - ease((t - 0.35) / 0.4)); c.globalAlpha = f; if (t > 0.35) { c.translate(0, d); poly(c, [[-s, -s * 0.95], [s, -s * 0.95], [s, 0], [-s, 0]], '#7a4a24', '#2d1a0c', 4); c.fillStyle = '#8f5a2e'; c.beginPath(); c.moveTo(-s, -s * 0.95); c.quadraticCurveTo(-s, -s * 1.55, 0, -s * 1.55); c.quadraticCurveTo(s, -s * 1.55, s, -s * 0.95); c.closePath(); c.fill(); c.strokeStyle = '#2d1a0c'; c.lineWidth = 4; c.stroke(); c.fillStyle = '#e0b354'; [-0.72, 0.58].forEach(function (x) { c.fillRect(x * s, -s * 1.42, s * 0.14, s * 1.42); }); c.fillRect(-s * 0.13, -s * 1.08, s * 0.26, s * 0.34); } c.restore(); };
  });
  E.rope = fx(2.5, 1.1, ['whoosh', 'magic'], function (g) {
    return function (c, t, k, f) { var y1 = g.H * 0.86, y0 = g.H * 0.17, n = 60, up = ease(t / 1.1), py = ease((t - 0.8) / 0.4); c.globalAlpha = f; if (py > 0) { c.save(); c.translate(g.cx, y0); c.scale(1, 0.3); glow(c, 0, 0, g.M * 0.4 * py, '170,140,255', 0.9); c.fillStyle = '#0c0820'; c.beginPath(); c.arc(0, 0, g.M * 0.2 * py, 0, TAU); c.fill(); c.strokeStyle = '#d7c6ff'; c.lineWidth = 10; c.beginPath(); c.arc(0, 0, g.M * 0.2 * py, t * 4, t * 4 + 5.4); c.stroke(); c.restore(); } [['#3a2410', 26], ['#c79a5b', 18]].forEach(function (s) { c.strokeStyle = s[0]; c.lineWidth = s[1]; c.beginPath(); for (var i = 0; i <= n * up; i++) { var q = i / n; c.lineTo(g.cx + Math.sin(q * 9 - t * 5) * 34 * (1 - up * 0.85), y1 + (y0 - y1) * q); } c.stroke(); }); c.strokeStyle = '#7d5829'; c.lineWidth = 4; for (var i = 0; i < n * up; i += 1.4) { var q = i / n, x = g.cx + Math.sin(q * 9 - t * 5) * 34 * (1 - up * 0.85), y = y1 + (y0 - y1) * q; c.beginPath(); c.moveTo(x - 9, y + 7); c.lineTo(x + 9, y - 7); c.stroke(); } c.strokeStyle = '#c79a5b'; c.lineWidth = 16; [1, 0.72, 0.44].forEach(function (r) { c.beginPath(); c.ellipse(g.cx, y1 + 14, g.M * 0.13 * r, g.M * 0.035 * r, 0, 0, TAU); c.stroke(); }); c.globalAlpha = 1; };
  });
  E.summon = fx(2.5, 1, ['choir', 'boom'], function (g) {
    var P = many(60, function () { return [rnd(0, TAU), rnd(0.2, 1), rnd(0.4, 1.1), rnd(0, 1)]; });
    return function (c, t, k, f) { var y = g.cy + g.M * 0.26, R = g.M * 0.36 * k; c.globalAlpha = f; c.save(); c.translate(g.cx, y); c.scale(1, 0.32); glow(c, 0, 0, R * 1.5, '120,255,200', 0.5); c.strokeStyle = '#a6ffdc'; c.lineWidth = 7; [1, 0.8].forEach(function (s) { c.beginPath(); c.arc(0, 0, R * s, 0, TAU); c.stroke(); }); c.rotate(t); var p = many(5, function (i) { var a = i * 2 / 5 * TAU; return [Math.cos(a) * R * 0.8, Math.sin(a) * R * 0.8]; }); poly(c, p, null, '#a6ffdc', 6); c.restore(); var b = ease((t - 0.5) / 0.5), gr = c.createLinearGradient(0, y, 0, 0); gr.addColorStop(0, 'rgba(150,255,215,' + 0.6 * b + ')'); gr.addColorStop(1, 'rgba(150,255,215,0)'); poly(c, [[g.cx - R * 0.8, y], [g.cx + R * 0.8, y], [g.cx + R, 0], [g.cx - R, 0]], gr); P.forEach(function (q) { var u = (q[3] + t * q[2]) % 1; c.fillStyle = 'rgba(220,255,240,' + (1 - u) + ')'; c.beginPath(); c.arc(g.cx + Math.cos(q[0]) * R * q[1], y - u * g.H * 0.55, 4, 0, TAU); c.fill(); }); c.globalAlpha = f * b; figure(c, g.cx, y - g.M * 0.2 + (1 - b) * 60, g.M * 0.44, 'rgba(20,70,60,.9)', '#d5fff0'); [-1, 1].forEach(function (m) { glow(c, g.cx + m * g.M * 0.022, y - g.M * 0.345 + (1 - b) * 60, 16, '180,255,220', 1); }); c.globalAlpha = 1; };
  }, 10);
  E.mirror = fx(2.3, 0.6, ['blink', 'bell'], function (g) {
    return function (c, t, k, f) { var h = g.M * 0.52, q = ease((t - 0.25) / 0.7); [-2, 2, -1, 1, 0].forEach(function (i) { var x = g.cx + i * h * 0.5 * q + (i ? Math.sin(t * 5 + i) * 8 : 0); c.globalAlpha = f * (i ? 0.5 - Math.abs(i) * 0.1 + 0.12 * Math.sin(t * 9 + i * 2) : 1); if (i) glow(c, x, g.cy, h * 0.6, '150,200,255', 0.35); figure(c, x, g.cy, h, i ? '#6fa3dd' : '#dbe8ff', '#eef6ff'); }); c.globalAlpha = 1; };
  });
  E.silence = fx(2.2, 1, 'slowtick', function (g) {
    return function (c, t, k, f) { c.globalAlpha = f; c.strokeStyle = '#c7d0e6'; for (var i = 0; i < 7; i++) { var r = g.M * 0.62 * (1 - ((t * 0.7 + i / 7) % 1)) * (1 - ease((t - 0.9) / 0.6)); c.lineWidth = 5; c.beginPath(); for (var a = 0; a <= 72; a++) { var q = a / 72 * TAU; c.lineTo(g.cx + Math.cos(q) * (r + Math.sin(q * 12 + t * 14) * 9 * (r / g.M)), g.cy + Math.sin(q) * (r + Math.sin(q * 12 + t * 14) * 9 * (r / g.M))); } c.stroke(); } var b = ease((t - 0.95) / 0.3), s = g.M * 0.22; if (b > 0) { c.save(); c.translate(g.cx, g.cy); c.scale(b, b); c.fillStyle = '#e6ebf7'; c.beginPath(); c.moveTo(-s, 0); c.quadraticCurveTo(-s * 0.4, -s * 0.6, 0, -s * 0.3); c.quadraticCurveTo(s * 0.4, -s * 0.6, s, 0); c.quadraticCurveTo(0, s * 0.9, -s, 0); c.fill(); c.strokeStyle = '#6b7690'; c.lineWidth = 5; c.beginPath(); c.moveTo(-s, 0); c.lineTo(s, 0); c.stroke(); c.strokeStyle = '#d9b36c'; c.lineWidth = s * 0.07; for (var j = 0; j < 5; j++) { if (t < 1.15 + j * 0.09) break; var x = (j - 2) * s * 0.34; c.beginPath(); c.moveTo(x - s * 0.11, -s * 0.34); c.lineTo(x + s * 0.11, s * 0.34); c.moveTo(x + s * 0.11, -s * 0.34); c.lineTo(x - s * 0.11, s * 0.34); c.stroke(); } c.restore(); } c.globalAlpha = 1; };
  });
  E.water = fx(2.4, 0.7, 'water', function (g) {
    var D = many(50, function () { return [rnd(0, g.W), rnd(300, 900), rnd(-120, 120), rnd(4, 11), rnd(0.4, 0.9)]; });
    return function (c, t, k, f) { var lvl = g.H * (1.05 - 0.55 * Math.sin(clamp(t / 2.4) * Math.PI)); c.globalAlpha = f; ['rgba(30,90,170,.75)', 'rgba(50,140,210,.6)', 'rgba(120,205,245,.5)'].forEach(function (col, j) { c.fillStyle = col; c.beginPath(); c.moveTo(-40, g.H + 60); for (var i = 0; i <= 40; i++) c.lineTo(i / 40 * g.W, lvl + j * 34 + Math.sin(i * 0.4 + t * (4 + j) + j * 2) * 26); c.lineTo(g.W + 40, g.H + 60); c.fill(); }); D.forEach(function (d) { var q = t - d[4]; if (q < 0) return; c.fillStyle = '#c9efff'; c.beginPath(); c.arc(d[0] + d[2] * q, lvl - d[1] * q + 800 * q * q, d[3], 0, TAU); c.fill(); }); c.globalAlpha = 1; };
  });
  Object.keys(E).forEach(function (k) { window.WizFx.add(k, E[k]); });

  /* Zaubername -> Effekt (erste passende Zeile gewinnt) */
  var MAP = [
    [/^schlaf|sanfte ruhe/, 'sleep'], [/^hast$|lange schritte|rascher rückzug/, 'haste'], [/verlangsamen|schwächestrahl/, 'slow'], [/festhalten|fesseln|band$|zwang|befehl/, 'hold'],
    [/magierhand|unsichtbarer diener/, 'hand'], [/mächtige unsichtbarkeit|^unsichtbarkeit|unauffind|spurlos|verschwimmen|verkleidung/, 'vanish'], [/nebelschritt|dimensionst|teleport|flimmern|verbannung/, 'blink'],
    [/windstoß|gasförm/, 'wind'], [/dunkelheit/, 'darkness'], [/^licht|tageslicht|tanzende|leuchtfeuer|dauerhafte flamme|feenfeuer/, 'light'], [/flieg|^flug|federfall|schweben$|sprung|^springen/, 'fly'],
    [/segnen|gebet|heldenmut|göttliche führung|widerstand|beistand|heiligtum|aura des lebens|todesschutz|fluch brechen|zielsicher|magische waffe|wiederbeleben/, 'bless'], [/verschonung|gute beeren|schwache genesung/, 'heal'],
    [/entdecken|hellsehen|arkanes auge|identifiz|unsichtbares sehen|dunkelsicht|aufspüren|weissagung|vorahnung|gedanken wahr|fallen finden|zone der wahrheit/, 'eye'], [/gestalt verändern|verwandlung|vergrößern|attribut verbessern/, 'morph'],
    [/^netz|spinnen/, 'web'], [/stinkende/, 'stink'], [/nebelwolke/, 'fog'], [/schneesturm/, 'Kälte'], [/furcht$|verderben|blindheit|tote beleben/, 'fear'],
    [/bezaubern|einflüsterung|freundschaft|besänftigen|beherrschen|hypnot|lachanfall|verwirrung|sprühende/, 'charm'], [/verstricken|pflanzen|stachel|druidenkunst|shillelagh/, 'vines'],
    [/gegenzauber|magie bannen/, 'counter'], [/ausbessern|verarbeitung|stein formen|klopfen/, 'mend'], [/taschenspielerei|thaumaturgie|elementalismus|illusion|trugbild|scheingelände/, 'trick'],
    [/sprachen verstehen|sprechen|zungen|verständigung|botschaft|tierbote|magischer mund|alarm/, 'speak'], [/scheibe/, 'disc'], [/seiltrick/, 'rope'],
    [/beschwören|finden|geisterross|rieseninsekt|hüter des glaubens/, 'summon'], [/spiegelbilder/, 'mirror'], [/^stille/, 'silence'], [/wasser/, 'water'], [/schild|rüstung|schutz|haut$|sphäre|hütte/, 'shield']
  ];
  window.WizFx.spellKind = function (name) { var n = String(name).toLowerCase().trim(); for (var i = 0; i < MAP.length; i++) if (MAP[i][0].test(n)) return MAP[i][1]; return null; };
})();
