/* Szenen außerhalb von Angriffen: Treffer und Heilung am Bildschirmrand, Kerze der Todesrettung, Rasten, Stufenaufstieg. */
(function () {
  'use strict';
  var F = window.WizFx, K = F.kit, TAU = Math.PI * 2, rnd = K.rnd, clamp = K.clamp, out3 = K.out3, glow = K.glow, poly = K.poly, S = K.SND, tone = K.tone, noise = K.noise;
  function ease(x) { x = clamp(x); return x * x * (3 - 2 * x); }
  function many(n, f) { var a = []; for (var i = 0; i < n; i++) a.push(f(i)); return a; }
  S.hurt = function (at) { tone(at, 170, 55, 0.22, 0.7); noise(at, 0.12, 0.45, 'lowpass', 1200, 300); };
  S.heart = function (at) { [0, 0.22, 1, 1.24, 2.15, 2.42].forEach(function (d, i) { tone(at + d, 62, 34, 0.24, i % 2 ? 0.6 : 0.9); }); };
  S.soft = function (at) { [659, 988].forEach(function (f, i) { tone(at + i * 0.09, f, f, 0.45, 0.12, 'sine', 0.02); }); };
  S.fanfare = function (at) { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(at + i * 0.08, f, f, 0.8, 0.13, 'triangle', 0.02); }); };
  S.snuff = function (at) { noise(at, 0.7, 0.35, 'highpass', 2500, 900, 1, 0.05); tone(at + 0.1, 220, 70, 1.6, 0.25, 'triangle'); };
  S.crackle = function (at) { noise(at, 3, 0.25, 'lowpass', 400, 700, 0.8, 0.5); for (var i = 0; i < 34; i++) noise(at + Math.random() * 2.9, 0.03, 0.4, 'highpass', 1500, 2500); };
  S.night = function (at) { for (var i = 0; i < 9; i++) for (var j = 0; j < 3; j++) tone(at + i * 0.26 + j * 0.05, 4200, 4100, 0.035, 0.04, 'sine'); [392, 494, 587, 784].forEach(function (f, i) { tone(at + 2.5 + i * 0.2, f, f, 1.5, 0.13, 'sine', 0.15); }); };

  var current = null;
  /* pass: Tippen geht durch (kurze Randeffekte); sonst überspringt ein Tipp die Szene */
  function stage(dur, draw, o) {
    o = o || {}; if (current) current();
    var wrap = document.createElement('div'); wrap.className = 'fx-stage' + (o.pass ? ' pass' : ''); wrap.setAttribute('aria-hidden', 'true');
    var cv = document.createElement('canvas'); wrap.appendChild(cv);
    if (o.word) { var w = document.createElement('div'); w.className = 'fx-word scene ' + (o.tone || ''); w.textContent = o.word; w.style.animationDelay = (o.wordAt || 0.3) + 's'; wrap.appendChild(w); if (o.sub) { var s = document.createElement('small'); s.textContent = o.sub; w.appendChild(s); } }
    document.body.appendChild(wrap);
    var W = wrap.clientWidth, H = wrap.clientHeight, dpr = Math.min(o.pass ? 1 : 1.5, window.devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr;
    var c = cv.getContext('2d'), start = null, raf = 0, done = false;
    if (o.sound) { F.unlock(); (o.snd || []).forEach(function (n) { K.sound(n[0], n[1] || 0); }); }
    function finish() { if (done) return; done = true; cancelAnimationFrame(raf); wrap.remove(); if (current === finish) current = null; if (o.done) o.done(); }
    current = finish; if (!o.pass) wrap.addEventListener('pointerdown', finish);
    var d = draw(W, H);
    raf = requestAnimationFrame(function frame(ts) { if (start === null) start = ts; var t = (ts - start) / 1000; if (t >= dur) { finish(); return; } c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); c.lineCap = c.lineJoin = 'round'; c.save(); d(c, t, 1 - clamp((t - dur + 0.4) / 0.4)); c.restore(); raf = requestAnimationFrame(frame); });
  }
  function edge(c, W, H, col, a, inner) { var g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * (inner || 0.32), W / 2, H / 2, Math.hypot(W, H) * 0.54); g.addColorStop(0, 'rgba(' + col + ',0)'); g.addColorStop(1, 'rgba(' + col + ',' + a + ')'); c.fillStyle = g; c.fillRect(0, 0, W, H); }

  /* ---------- Trefferpunkte ---------- */
  function hurt(share, o) {
    var p = 0.3 + 0.7 * clamp(share * 1.6), m = document.getElementById('main');
    if (m && m.animate) { var d = 4 + 12 * p; m.animate([0, -1, 0.9, -0.7, 0.5, -0.25, 0].map(function (x) { return { transform: 'translate(' + x * d + 'px,' + x * d * 0.4 + 'px)' }; }), { duration: 260 + 220 * p }); }
    stage(0.55 + 0.4 * p, function (W, H) {
      var cuts = many(p > 0.85 ? 3 : 1, function (i) { return [W * rnd(0.55, 0.95), H * rnd(0.05, 0.35), W * rnd(0.05, 0.4), H * rnd(0.6, 0.95), i * 0.06]; });
      return function (c, t) { var f = 1 - clamp(t / (0.55 + 0.4 * p)); edge(c, W, H, '215,20,24', 0.95 * p * f, 0.42 - 0.2 * p); if (p > 0.6) cuts.forEach(function (q) { var u = clamp((t - q[4]) / 0.12); if (!u) return; c.globalAlpha = f * 0.8; var x = q[0] + (q[2] - q[0]) * u, y = q[1] + (q[3] - q[1]) * u, mx = (q[0] + x) / 2, my = (q[1] + y) / 2; poly(c, [[q[0], q[1]], [mx + 9, my + 7], [x, y], [mx - 9, my - 7]], '#ffd9d4'); c.globalAlpha = 1; }); };
    }, { pass: true, sound: o.sound, snd: [['hurt']] });
  }
  function heal(share, full, o) {
    var p = 0.4 + 0.6 * clamp(share * 2);
    stage(full ? 1.9 : 1, function (W, H) {
      var n = full ? 70 : Math.round(12 + 26 * p), P = many(n, function () { return [rnd(0, W), rnd(0.55, 1.1) * H, rnd(140, 420), rnd(7, 17), rnd(0, 0.35)]; });
      return function (c, t) {
        var f = 1 - clamp((t - (full ? 1.2 : 0.4)) / (full ? 0.7 : 0.6)), k = out3(t / 0.25);
        edge(c, W, H, full ? '255,205,95' : '70,215,120', 0.6 * p * f * k);
        if (full) { var r = Math.hypot(W, H) * 0.6 * out3(t / 1); c.strokeStyle = 'rgba(255,235,170,' + 0.9 * (1 - clamp(t / 1)) + ')'; c.lineWidth = 16 * (1 - clamp(t)) + 1; c.beginPath(); c.arc(W / 2, H / 2, r, 0, TAU); c.stroke(); }
        P.forEach(function (q, i) { var u = t - q[4]; if (u < 0) return; var y = q[1] - q[2] * u, s = q[3]; c.globalAlpha = f * clamp(u * 6); c.fillStyle = full ? (i % 3 ? '#ffe08a' : '#fff') : '#8df0ad'; c.fillRect(q[0] - s / 5, y - s, s / 2.5, 2 * s); c.fillRect(q[0] - s, y - s / 5, 2 * s, s / 2.5); }); c.globalAlpha = 1;
      };
    }, { pass: true, sound: o.sound, snd: full ? [['fanfare']] : [['soft']], word: full ? 'Volle Kraft!' : '', wordAt: 0.15, tone: 'gold' });
  }
  function temp(o) { stage(1, function (W, H) { return function (c, t) { var f = 1 - clamp((t - 0.35) / 0.65); edge(c, W, H, '110,190,255', 0.65 * f); c.strokeStyle = 'rgba(200,235,255,' + f + ')'; c.lineWidth = 6; c.strokeRect(14 + 20 * (1 - out3(t / 0.3)), 14, W - 28 - 40 * (1 - out3(t / 0.3)), H - 28); }; }, { pass: true, sound: o.sound, snd: [['bell']] }); }
  /* 0 TP: Bild wird dunkel, drei Herzschläge */
  function down(o) {
    stage(3.1, function (W, H) {
      var M = Math.min(W, H);
      return function (c, t, f) { var beat = 0; [0, 0.22, 1, 1.24, 2.15, 2.42].forEach(function (b, i) { var u = t - b; if (u >= 0) beat = Math.max(beat, Math.exp(-u * 7) * (i % 2 ? 0.7 : 1) * (1 - b * 0.18)); }); c.globalAlpha = f; c.fillStyle = 'rgba(5,0,4,' + 0.55 * clamp(t * 3) + ')'; c.fillRect(0, 0, W, H); edge(c, W, H, '130,0,12', 0.55 + 0.45 * beat, 0.3 - 0.2 * beat); var s = M * 0.13 * (1 + 0.22 * beat); c.translate(W / 2, H * 0.42); glow(c, 0, 0, s * 3.2, '255,30,40', 0.25 + 0.6 * beat); c.scale(s / 100, s / 100); c.fillStyle = '#8e0f1f'; c.strokeStyle = '#ff6a6a'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 95); c.bezierCurveTo(-170, -30, -70, -130, 0, -45); c.bezierCurveTo(70, -130, 170, -30, 0, 95); c.fill(); c.stroke(); c.strokeStyle = '#1a0206'; c.lineWidth = 6; c.beginPath(); c.moveTo(-8, -48); c.lineTo(14, -14); c.lineTo(-12, 14); c.lineTo(10, 50); c.lineTo(0, 92); c.stroke(); };
    }, { sound: o.sound, snd: [['hurt'], ['heart', 0.05]], word: 'Bewusstlos', wordAt: 0.5, tone: 'kill', done: o.done });
  }

  /* ---------- Kerze ---------- */
  function flame(c, x, y, h, t, sway, blue) {
    if (h <= 1) return; var w = h * 0.3, tip = Math.sin(t * 7) * w * 0.35 * sway + Math.sin(t * 17) * w * 0.2 * sway;
    glow(c, x, y - h * 0.5, h * 3.4, blue ? '150,190,255' : '255,170,70', 0.45); glow(c, x, y - h * 0.45, h * 1.2, blue ? '200,220,255' : '255,215,130', 0.7);
    [[1, blue ? '#5f8dff' : '#ff7a1f'], [0.74, blue ? '#a9c6ff' : '#ffc13f'], [0.42, '#fffbe2']].forEach(function (q) { var a = h * q[0], b = w * q[0]; c.fillStyle = q[1]; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x - b * 1.5, y - a * 0.22, x - b * 0.7 + tip * 0.3, y - a * 0.6, x + tip * q[0], y - a); c.bezierCurveTo(x + b * 0.7 + tip * 0.3, y - a * 0.6, x + b * 1.5, y - a * 0.22, x, y); c.fill(); });
  }
  function wax(c, x, y, s) {
    var g = c.createLinearGradient(x - s * 0.3, 0, x + s * 0.3, 0); g.addColorStop(0, '#b9a77f'); g.addColorStop(0.4, '#fff4d8'); g.addColorStop(1, '#9b8660'); c.fillStyle = g;
    c.beginPath(); c.moveTo(x - s * 0.3, y); c.quadraticCurveTo(x, y + s * 0.13, x + s * 0.3, y - s * 0.02); c.lineTo(x + s * 0.3, y + s * 1.3); c.lineTo(x - s * 0.3, y + s * 1.3); c.fill();
    c.fillStyle = '#f7e9c6'; [[-0.27, 0.5], [-0.1, 0.24], [0.2, 0.68]].forEach(function (d) { c.beginPath(); c.moveTo(x + d[0] * s - s * 0.045, y); c.lineTo(x + d[0] * s - s * 0.045, y + d[1] * s); c.arc(x + d[0] * s, y + d[1] * s, s * 0.045, Math.PI, 0, true); c.lineTo(x + d[0] * s + s * 0.045, y); c.fill(); });
    c.fillStyle = '#d9b36c'; c.strokeStyle = '#4a3310'; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y + s * 1.34, s * 0.75, s * 0.15, 0, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.arc(x + s * 0.85, y + s * 1.3, s * 0.15, 0, TAU); c.lineWidth = s * 0.07; c.strokeStyle = '#d9b36c'; c.stroke();
    c.strokeStyle = '#2a1a10'; c.lineWidth = s * 0.04; c.beginPath(); c.moveTo(x, y + s * 0.05); c.lineTo(x + s * 0.02, y - s * 0.13); c.stroke();
  }
  function smoke(c, x, y, s, t) { c.strokeStyle = '#c8cede'; for (var j = 0; j < 2; j++) { c.lineWidth = s * (0.07 - j * 0.03); c.beginPath(); for (var i = 0; i <= 24; i++) { var q = i / 24; if (q > t * 0.9) break; c.globalAlpha *= 0.985; c.lineTo(x + Math.sin(q * 8 - t * 2.4 + j) * s * 0.3 * q, y - q * s * 2); } c.stroke(); } }
  /* kind: ok | fail | stable | dead | up; left: verbleibende Fehlschläge vorher -> nachher */
  function candle(kind, before, after, o) {
    var word = { ok: 'Du hältst durch', fail: 'Die Flamme schwindet', stable: 'Stabil!', dead: 'Erloschen', up: 'Zurück im Leben!' }[kind], size = function (n) { return [0, 0.36, 0.66, 1][Math.max(0, Math.min(3, 3 - n))]; };
    stage(kind === 'dead' ? 3.4 : 2.6, function (W, H) {
      var M = Math.min(W, H), s = M * 0.17, x = W / 2, y = H * 0.4, sp = many(60, function () { return [rnd(0, TAU), rnd(80, 420), rnd(2, 5)]; });
      return function (c, t, f) {
        c.globalAlpha = f; c.fillStyle = 'rgba(4,5,12,' + 0.88 * clamp(t * 4) + ')'; c.fillRect(0, 0, W, H);
        var a = size(before), b = kind === 'up' ? 1.75 : kind === 'stable' ? 1.25 : size(after), q = ease((t - 0.7) / 0.6), h = s * (a + (b - a) * q), sway = 1;
        if (kind === 'fail' || kind === 'dead') { var tr = t > 0.45 && t < 1.35 ? 1 : 0; sway = 1 + tr * 2.2; h *= 1 - tr * 0.55 * Math.abs(Math.sin(t * 21)); }
        if (kind === 'ok') h *= 1 + 0.3 * Math.sin(clamp((t - 0.6) / 0.7) * Math.PI);
        if (kind === 'up' && t > 0.8) { var u = t - 0.8; glow(c, x, y - s * 0.4, M * 0.9 * out3(u * 1.5), '255,215,120', 0.7); sp.forEach(function (p) { c.globalAlpha = f * clamp(1.4 - u); c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(x + Math.cos(p[0]) * p[1] * u * 1.4, y - s * 0.5 + Math.sin(p[0]) * p[1] * u * 1.4 + 160 * u * u, p[2], 0, TAU); c.fill(); }); c.globalAlpha = f; }
        wax(c, x, y, s); flame(c, x + s * 0.02, y - s * 0.08, h, t, sway, kind === 'stable' && q > 0.5); if (kind === 'dead' && t > 1.25) smoke(c, x, y - s * 0.12, s, t - 1.25);
      };
    }, { sound: o.sound, snd: { ok: [['soft', 0.7]], fail: [['snuff', 0.5]], stable: [['heal', 0.7]], dead: [['snuff', 0.9], ['kill', 1.3]], up: [['fanfare', 0.8]] }[kind], word: word, sub: o.sub, wordAt: kind === 'dead' ? 1.4 : 0.8, tone: kind === 'dead' || kind === 'fail' ? 'kill' : 'gold', done: o.done });
  }

  /* ---------- Rasten ---------- */
  function hills(c, W, H, cols) { cols.forEach(function (col, j) { c.fillStyle = col; c.beginPath(); c.moveTo(-10, H + 10); for (var i = 0; i <= 30; i++) c.lineTo(i / 30 * W, H * (0.68 + j * 0.09) + Math.sin(i * 0.42 + j * 2.2) * H * 0.045 + Math.sin(i * 0.9 + j) * H * 0.012); c.lineTo(W + 10, H + 10); c.fill(); }); }
  function firs(c, W, H, col) { c.fillStyle = col; [0.03, 0.1, 0.16, 0.24, 0.77, 0.84, 0.91, 0.98].forEach(function (x, i) { var h = H * (0.24 + (i * 7 % 5) * 0.03), b = H * 0.86; for (var j = 0; j < 4; j++) { var y = b - h + j * h * 0.2, w = h * (0.09 + j * 0.055); poly(c, [[x * W, y], [x * W + w, y + h * 0.33], [x * W - w, y + h * 0.33]], col); } c.fillRect(x * W - 5, b - 12, 10, 26); }); }
  function shortRest(o) {
    stage(3.4, function (W, H) {
      var M = Math.min(W, H), x = W / 2, y = H * 0.72, st = many(90, function () { return [rnd(0, W), rnd(0, H * 0.6), rnd(0.6, 2), rnd(0, 6)]; }), sp = many(50, function () { return [rnd(-0.07, 0.07) * M, rnd(0, 1), rnd(0.25, 0.6), rnd(0, 6)]; });
      return function (c, t, f) {
        c.globalAlpha = f * clamp(t * 3); var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0a1030'); g.addColorStop(0.7, '#2b2450'); g.addColorStop(1, '#150f1e'); c.fillStyle = g; c.fillRect(0, 0, W, H);
        st.forEach(function (s) { c.fillStyle = 'rgba(255,255,255,' + (0.5 + 0.4 * Math.sin(t * 3 + s[3])) + ')'; c.fillRect(s[0], s[1], s[2], s[2]); });
        firs(c, W, H, '#0b1220'); c.fillStyle = '#120e18'; c.fillRect(0, H * 0.84, W, H); c.save(); c.translate(x, y + M * 0.09); c.scale(1, 0.3); glow(c, 0, 0, M * (0.62 + 0.03 * Math.sin(t * 13)), '255,140,50', 0.7); c.restore();
        [[-1, 0.2], [1, -0.2]].forEach(function (l) { c.save(); c.translate(x, y + M * 0.045); c.rotate(l[1]); c.fillStyle = '#4c2c17'; c.strokeStyle = '#1d0f07'; c.lineWidth = 3; c.beginPath(); c.rect(-M * 0.13, -M * 0.02, M * 0.26, M * 0.04); c.fill(); c.stroke(); c.fillStyle = '#c98e52'; c.beginPath(); c.ellipse(l[0] * M * 0.13, 0, M * 0.012, M * 0.02, 0, 0, TAU); c.fill(); c.restore(); });
        var k = out3((t - 0.25) / 0.7); flame(c, x - M * 0.055, y + M * 0.03, M * 0.16 * k, t + 1, 1.2); flame(c, x + M * 0.055, y + M * 0.03, M * 0.18 * k, t * 1.1 + 4, 1.2); flame(c, x, y + M * 0.035, M * 0.27 * k, t, 1);
        for (var i = 0; i < 9; i++) { var a = i / 8 * Math.PI; c.fillStyle = i % 2 ? '#5f6473' : '#767c8d'; c.beginPath(); c.ellipse(x - Math.cos(a) * M * 0.17, y + M * 0.055 + Math.sin(a) * M * 0.03, M * 0.026, M * 0.018, 0, 0, TAU); c.fill(); }
        sp.forEach(function (p) { var u = (p[1] + t * p[2]) % 1; c.fillStyle = 'rgba(255,190,90,' + (1 - u) * k + ')'; c.beginPath(); c.arc(x + p[0] + Math.sin(u * 9 + p[3]) * 24, y - u * H * 0.5, 2.6, 0, TAU); c.fill(); });
      };
    }, { sound: o.sound, snd: [['crackle', 0.2]], word: 'Kurze Rast', wordAt: 0.6, tone: 'calm', done: o.done });
  }
  function mixc(a, b, q) { return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * q); }).join(',') + ')'; }
  function longRest(o) {
    stage(5, function (W, H) {
      var M = Math.min(W, H), st = many(150, function () { return [rnd(0, W), rnd(0, H * 0.7), rnd(0.7, 2.4), rnd(0, 6)]; });
      return function (c, t, f) {
        var d = ease((t - 2) / 1.7), g = c.createLinearGradient(0, 0, 0, H * 0.8); g.addColorStop(0, mixc([7, 10, 34], [88, 150, 214], d)); g.addColorStop(0.6, mixc([28, 28, 78], [250, 190, 140], d)); g.addColorStop(1, mixc([50, 40, 96], [255, 226, 150], d));
        c.globalAlpha = f * clamp(t * 3); c.fillStyle = g; c.fillRect(0, 0, W, H);
        st.forEach(function (s) { c.fillStyle = 'rgba(255,255,255,' + (0.55 + 0.4 * Math.sin(t * 3 + s[3])) * (1 - d) + ')'; c.fillRect(s[0], s[1], s[2], s[2]); });
        var q = clamp(t / 2.7), mx = W * (0.3 + 0.62 * q), my = H * (0.2 + 0.75 * q * q), r = M * 0.075; glow(c, mx, my, r * 3.6, '210,220,255', 0.45 * (1 - d)); c.fillStyle = '#f1f0e0'; c.beginPath(); c.arc(mx, my, r, 0, TAU); c.fill(); c.fillStyle = 'rgba(180,180,190,.55)'; [[-0.3, -0.2, 0.22], [0.25, 0.3, 0.16], [0.3, -0.35, 0.11]].forEach(function (z) { c.beginPath(); c.arc(mx + z[0] * r, my + z[1] * r, z[2] * r, 0, TAU); c.fill(); });
        var sy = H * (0.92 - 0.45 * d), sx = W / 2; if (d > 0) { c.save(); c.translate(sx, sy); c.rotate(t * 0.12); for (var i = 0; i < 16; i++) { c.rotate(TAU / 16); poly(c, [[-14, 0], [14, 0], [58, -H * 1.1], [-58, -H * 1.1]], 'rgba(255,240,180,' + 0.13 * d + ')'); } c.restore(); glow(c, sx, sy, M * 0.75, '255,225,130', 0.9 * d); c.fillStyle = '#fff6cf'; c.beginPath(); c.arc(sx, sy, M * 0.1, 0, TAU); c.fill(); }
        hills(c, W, H, [mixc([28, 30, 70], [126, 140, 120], d), mixc([18, 22, 52], [84, 122, 80], d), mixc([9, 12, 30], [44, 88, 54], d)]);
        var tx = W * 0.82, ty = H * 0.86, s = M * 0.1; poly(c, [[tx, ty - s * 1.25], [tx + s * 1.25, ty], [tx - s * 1.25, ty]], mixc([72, 44, 34], [190, 104, 62], d), '#1c1010', 3); poly(c, [[tx, ty - s * 1.25], [tx + s * 0.32, ty], [tx - s * 0.32, ty]], d < 0.5 ? '#ffb950' : '#5b3020'); if (d < 0.6) glow(c, tx, ty - s * 0.3, s * 2.2, '255,170,70', 0.5 * (1 - d));
        if (d > 0.6) { c.strokeStyle = 'rgba(40,40,60,' + (d - 0.6) * 2.2 + ')'; c.lineWidth = 4; [[0.2, 0.22], [0.26, 0.28], [0.15, 0.3]].forEach(function (b, i) { var x = W * (b[0] + (t - 3) * 0.05), y = H * b[1], w = 18 + 6 * Math.sin(t * 9 + i); c.beginPath(); c.moveTo(x - 20, y - w * 0.5); c.quadraticCurveTo(x - 8, y - w * 0.6, x, y); c.quadraticCurveTo(x + 8, y - w * 0.6, x + 20, y - w * 0.5); c.stroke(); }); }
      };
    }, { sound: o.sound, snd: [['night', 0.1]], word: 'Ausgeruht!', wordAt: 3.1, tone: 'gold', done: o.done });
  }

  /* ---------- Stufenaufstieg: der Hammer vom Startbildschirm schmiedet die neue Stufe ---------- */
  var ANVIL = 'M28 126H152V135Q150 144 128 146H122V153Q124 163 142 167V178H62V167Q80 163 82 153V146Q52 144 28 126Z';
  function levelUp(from, to, o) {
    var HIT = [0.75, 1.5, 2.3], END = 4.6;
    stage(END, function (W, H) {
      var M = Math.min(W, H), z = M * 0.0036, an = new Path2D(ANVIL), sp = HIT.map(function (h, j) { return many(26 + j * 34, function () { var a = rnd(-2.9, -0.24); return [Math.cos(a) * rnd(60, 190 + j * 70), Math.sin(a) * rnd(60, 190 + j * 80), rnd(0.5, 1.1)]; }); });
      function num(c, n, col, s, gl) { c.save(); c.translate(92, 124); c.scale(s, s); c.font = '800 78px Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.shadowColor = gl; c.shadowBlur = 40; c.fillStyle = col; c.fillText(n, 0, -4); c.shadowBlur = 0; c.strokeStyle = '#5b3a10'; c.lineWidth = 1.6; c.strokeText(n, 0, -4); c.restore(); }
      return function (c, t, f) {
        c.globalAlpha = f; c.fillStyle = 'rgba(9,12,24,' + 0.93 * clamp(t * 4) + ')'; c.fillRect(0, 0, W, H);
        var last = -1; HIT.forEach(function (h, i) { if (t >= h) last = i; }); var since = last < 0 ? 9 : t - HIT[last], sh = since < 0.2 ? (0.2 - since) * 34 * (last + 1) : 0;
        c.translate(W / 2 + rnd(-sh, sh), H * 0.4 + rnd(-sh, sh)); c.scale(z, z); c.translate(-92, -100);
        glow(c, 92, 100, 190, last === 2 ? '255,190,80' : '255,130,50', 0.25 + 0.6 * Math.max(0, 1 - since * 1.4));
        if (last === 2) { c.save(); c.translate(92, 90); c.rotate(t * 0.4); for (var r = 0; r < 14; r++) { c.rotate(TAU / 14); poly(c, [[-3, 0], [3, 0], [13, -210 * out3(since)], [-13, -210 * out3(since)]], 'rgba(255,220,130,.13)'); } c.restore(); }
        c.fillStyle = '#39446b'; c.strokeStyle = '#d9b36c'; c.lineWidth = 3; c.fill(an); c.stroke(an);
        var heat = clamp((last + 1) / 3 + 0.1), sq = since < 0.16 ? 1 - 0.2 * (1 - since / 0.16) : 1;
        if (last < 2) num(c, String(from), mixc([150, 160, 190], [255, 120, 40], heat), sq, 'rgba(255,120,40,' + heat + ')'); else num(c, String(to), mixc([255, 255, 255], [255, 210, 110], since), 1 + 0.45 * Math.exp(-since * 5) + 0.12 * out3(since), '#ffb43c');
        HIT.forEach(function (h, j) { var u = t - h; if (u < 0) return; sp[j].forEach(function (p) { if (u > p[2]) return; c.strokeStyle = 'rgba(255,' + Math.round(230 - u * 130) + ',110,' + (1 - u / p[2]) + ')'; c.lineWidth = 2.2; var x = 92 + p[0] * u * 1.5, y = 118 + p[1] * u * 1.5 + 110 * u * u; c.beginPath(); c.moveTo(x, y); c.lineTo(x - p[0] * 0.07, y - (p[1] + 150 * u) * 0.07); c.stroke(); }); if (u < 0.14) glow(c, 92, 66, 90, '255,255,230', 1 - u / 0.14); });
        var nx = HIT.filter(function (h) { return h > t; })[0], a = 0.95; if (nx !== undefined) { var w = nx - t; a = w < 0.13 ? 0.95 * (w / 0.13) : 0.95 * (since < 0.4 ? ease(since / 0.4) : 1); if (last < 0 && w > 0.13) a = 0.95; } else a = 0.95 * ease(since / 0.5);
        if (nx !== undefined || since < 0.9) { c.save(); c.globalAlpha = f * (nx === undefined ? 1 - since / 0.9 : 1); c.translate(196, 56); c.rotate(a); c.fillStyle = '#7a4a24'; c.strokeStyle = '#2b1808'; c.lineWidth = 2; c.beginPath(); c.rect(-88, -5, 92, 10); c.fill(); c.stroke(); var g = c.createLinearGradient(-122, 0, -86, 0); g.addColorStop(0, '#8a94ab'); g.addColorStop(0.5, '#eef2fa'); g.addColorStop(1, '#8a94ab'); c.fillStyle = g; c.beginPath(); c.rect(-122, -24, 36, 48); c.fill(); c.stroke(); c.restore(); }
      };
    }, { sound: o.sound, snd: [['clang', HIT[0]], ['clang', HIT[1]], ['clang', HIT[2]], ['boom', HIT[2]], ['fanfare', HIT[2] + 0.15]], word: 'Stufe ' + to + '!', sub: o.sub, wordAt: 2.6, tone: 'gold', done: o.done });
  }

  /* Stehende Kerze für den Todesbildschirm */
  function deadCandle(cv) { var c = cv.getContext('2d'), t0 = null; requestAnimationFrame(function f(ts) { if (!cv.isConnected) return; if (t0 === null) t0 = ts; var t = (ts - t0) / 1000; c.clearRect(0, 0, cv.width, cv.height); c.save(); wax(c, cv.width / 2, cv.height * 0.55, 92); c.globalAlpha = 0.7; smoke(c, cv.width / 2, cv.height * 0.51, 92, t); c.restore(); requestAnimationFrame(f); }); }
  window.WizScenes = { hurt: hurt, heal: heal, temp: temp, down: down, candle: candle, shortRest: shortRest, longRest: longRest, levelUp: levelUp, deadCandle: deadCandle, stop: function () { if (current) current(); } };
})();
