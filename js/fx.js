/* Kampf- und Zaubereffekte: Vollbild-Canvas mit selbst erzeugten Klängen. */
(function () {
  'use strict';
  var TAU = Math.PI * 2;

  /* ---------- Klang (WebAudio, ohne Dateien) ---------- */
  var ac = null, noiseBuf = null;
  function unlock() {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    if (!ac) {
      ac = new AC();
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
  }
  function env(at, dur, vol, attack) {
    var g = ac.createGain(), t = ac.currentTime + at;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + (attack || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(ac.destination); return g;
  }
  function tone(at, f0, f1, dur, vol, type, attack) {
    var o = ac.createOscillator(), t = ac.currentTime + at;
    o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    o.connect(env(at, dur, vol, attack)); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(at, dur, vol, type, f0, f1, q, attack) {
    var s = ac.createBufferSource(), f = ac.createBiquadFilter(), t = ac.currentTime + at;
    s.buffer = noiseBuf; f.type = type; f.Q.value = q || 1;
    f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    s.connect(f); f.connect(env(at, dur, vol, attack)); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  var SND = {
    whoosh: function (at) { noise(at, 0.4, 0.5, 'bandpass', 300, 2600, 2.5, 0.2); },
    clang: function (at) { [523, 1187, 1763, 2489, 3301].forEach(function (f, i) { tone(at, f, f * 0.995, 0.9 - i * 0.12, 0.16 - i * 0.02, i % 2 ? 'square' : 'triangle'); }); noise(at, 0.12, 0.7, 'highpass', 2500, 2500); },
    thud: function (at) { tone(at, 140, 40, 0.35, 0.8); noise(at, 0.18, 0.5, 'lowpass', 700, 200); },
    twang: function (at) { tone(at, 330, 160, 0.25, 0.3, 'triangle'); },
    ice: function (at) { for (var i = 0; i < 26; i++) tone(at + Math.random() * 1.1, 1800 + Math.random() * 3600, 1500, 0.07, 0.07, 'triangle'); noise(at, 1.2, 0.22, 'highpass', 3000, 6000, 1, 0.5); },
    fire: function (at) { noise(at, 1.6, 0.7, 'lowpass', 300, 1100, 0.8, 0.25); for (var i = 0; i < 18; i++) noise(at + 0.3 + Math.random() * 1.1, 0.04, 0.35, 'highpass', 1800, 1800); },
    zap: function (at) { noise(at, 0.35, 0.8, 'highpass', 1200, 4000); tone(at, 900, 60, 0.3, 0.25, 'sawtooth'); noise(at + 0.12, 1.1, 0.6, 'lowpass', 500, 80); },
    boom: function (at) { tone(at, 110, 28, 1.1, 0.9); noise(at, 0.9, 0.6, 'lowpass', 900, 90); },
    magic: function (at) { [660, 880, 1320].forEach(function (f, i) { tone(at + i * 0.09, f, f * 1.5, 0.5, 0.14, 'sine', 0.03); }); },
    dart: function (at) { for (var i = 0; i < 3; i++) tone(at + i * 0.12, 500, 1600, 0.28, 0.16, 'triangle'); },
    heal: function (at) { [523, 659, 784, 1047].forEach(function (f, i) { tone(at + i * 0.13, f, f, 0.9, 0.14, 'sine', 0.05); }); },
    bell: function (at) { [392, 587, 988].forEach(function (f) { tone(at, f, f, 1.2, 0.16, 'sine', 0.02); }); },
    bubble: function (at) { for (var i = 0; i < 16; i++) { var f = 150 + Math.random() * 300; tone(at + Math.random(), f, f * 2.4, 0.09, 0.2); } noise(at, 1.2, 0.2, 'highpass', 4000, 2000, 1, 0.2); },
    dark: function (at) { tone(at, 90, 45, 1.6, 0.4, 'sawtooth', 0.3); tone(at, 95, 52, 1.6, 0.3, 'sawtooth', 0.3); },
    psy: function (at) { for (var i = 0; i < 5; i++) tone(at + i * 0.16, 400 + i * 60, 900 - i * 40, 0.4, 0.12, 'sine', 0.1); },
    miss: function (at) { noise(at, 0.5, 0.45, 'bandpass', 2200, 250, 2, 0.15); tone(at + 0.35, 220, 130, 0.45, 0.18, 'triangle'); },
    kill: function (at) { tone(at, 70, 25, 1.4, 0.9); [196, 233, 294].forEach(function (f) { tone(at + 0.05, f, f * 0.5, 1.3, 0.14, 'sawtooth'); }); }
  };
  function sound(name, at) { if (ac && SND[name]) try { SND[name](at || 0); } catch (e) { /* ohne Ton weiter */ } }

  /* ---------- Zeichenhelfer ---------- */
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(x) { return Math.max(0, Math.min(1, x)); }
  function out3(x) { return 1 - Math.pow(1 - clamp(x), 3); }
  function glow(c, x, y, r, col, a) {
    if (r <= 0 || a <= 0) return;
    var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(' + col + ',' + a + ')'); g.addColorStop(1, 'rgba(' + col + ',0)');
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function poly(c, pts, fill, stroke, lw) {
    c.beginPath(); pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 2; c.lineJoin = 'round'; c.stroke(); }
  }
  function steel(c, x0, x1) { var g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, '#6d7788'); g.addColorStop(0.45, '#f4f7fb'); g.addColorStop(0.55, '#b9c2d2'); g.addColorStop(1, '#5b6474'); return g; }

  /* Waffen zeigen mit der Spitze nach oben, Länge etwa 400 Einheiten */
  var WEAPON = {
    sword: function (c) {
      poly(c, [[0, -230], [24, -185], [22, 80], [-22, 80], [-24, -185]], steel(c, -24, 24), '#2b3242', 3);
      c.fillStyle = 'rgba(60,70,90,.5)'; c.fillRect(-3, -180, 6, 250);
      poly(c, [[-78, 74], [-20, 82], [20, 82], [78, 74], [70, 102], [-70, 102]], '#d9b36c', '#6b4d12', 3);
      c.fillStyle = '#5a3520'; c.fillRect(-13, 102, 26, 74); c.strokeStyle = '#2e1a0e'; for (var y = 112; y < 172; y += 12) { c.beginPath(); c.moveTo(-13, y); c.lineTo(13, y + 7); c.stroke(); }
      c.fillStyle = '#d9b36c'; c.beginPath(); c.arc(0, 192, 20, 0, TAU); c.fill(); c.stroke();
    },
    dagger: function (c) {
      poly(c, [[0, -150], [30, -80], [18, 40], [-18, 40], [-30, -80]], steel(c, -30, 30), '#2b3242', 3);
      poly(c, [[-56, 38], [56, 38], [46, 60], [-46, 60]], '#d9b36c', '#6b4d12', 3);
      c.fillStyle = '#4a2c1a'; c.fillRect(-13, 60, 26, 70); c.fillStyle = '#d9b36c'; c.beginPath(); c.arc(0, 142, 17, 0, TAU); c.fill();
    },
    axe: function (c) {
      c.fillStyle = '#6a4226'; c.fillRect(-12, -170, 24, 370);
      c.beginPath(); c.moveTo(8, -160); c.quadraticCurveTo(80, -190, 118, -215); c.quadraticCurveTo(170, -110, 118, -10); c.quadraticCurveTo(75, -50, 8, -60); c.closePath();
      c.fillStyle = steel(c, 0, 160); c.fill(); c.strokeStyle = '#2b3242'; c.lineWidth = 4; c.stroke();
      c.fillStyle = '#d9b36c'; c.fillRect(-15, -168, 30, 112);
    },
    hammer: function (c) {
      c.fillStyle = '#6a4226'; c.fillRect(-13, -130, 26, 320);
      poly(c, [[-95, -200], [95, -200], [110, -165], [95, -110], [-95, -110], [-110, -165]], steel(c, -110, 110), '#2b3242', 4);
      c.fillStyle = '#d9b36c'; c.fillRect(-20, -204, 40, 98); c.fillRect(-17, 170, 34, 26);
    },
    spear: function (c) {
      c.fillStyle = '#6a4226'; c.fillRect(-8, -150, 16, 380);
      poly(c, [[0, -260], [28, -180], [9, -135], [-9, -135], [-28, -180]], steel(c, -28, 28), '#2b3242', 3);
      c.fillStyle = '#d9b36c'; c.fillRect(-12, -140, 24, 18);
    },
    arrow: function (c) {
      c.fillStyle = '#a9804f'; c.fillRect(-5, -150, 10, 320);
      poly(c, [[0, -215], [24, -148], [0, -162], [-24, -148]], steel(c, -24, 24), '#2b3242', 2);
      [-1, 1].forEach(function (s) { poly(c, [[s * 4, 110], [s * 34, 150], [s * 32, 200], [s * 4, 165]], s < 0 ? '#b8392f' : '#d9d3c3'); });
    },
    stone: function (c) {
      poly(c, [[-42, -18], [-18, -46], [26, -40], [48, -6], [30, 36], [-14, 44], [-44, 20]], '#8b8f98', '#3e424b', 4);
      poly(c, [[-18, -46], [26, -40], [4, -6], [-30, -12]], '#b9bdc6');
    }
  };

  function wood(c, x, y, w, h) { c.fillStyle = '#6a4226'; c.fillRect(x, y, w, h); c.fillStyle = 'rgba(255,220,170,.18)'; c.fillRect(x, y, w * 0.35, h); }
  function chain(c, x0, y0, x1, y1) { c.strokeStyle = '#aab3c4'; c.lineWidth = 5; for (var i = 0; i <= 6; i++) { c.beginPath(); c.ellipse(x0 + (x1 - x0) * i / 6, y0 + (y1 - y0) * i / 6, i % 2 ? 6 : 10, i % 2 ? 12 : 9, 0, 0, TAU); c.stroke(); } }
  function spikes(c, x, y, r) {
    for (var i = 0; i < 10; i++) { var a = i / 10 * TAU; poly(c, [[x + Math.cos(a - 0.22) * r, y + Math.sin(a - 0.22) * r], [x + Math.cos(a) * r * 1.65, y + Math.sin(a) * r * 1.65], [x + Math.cos(a + 0.22) * r, y + Math.sin(a + 0.22) * r]], '#cfd6e4', '#2b3242', 2); }
    var g = c.createRadialGradient(x - r * 0.35, y - r * 0.35, 2, x, y, r); g.addColorStop(0, '#e6ebf4'); g.addColorStop(1, '#4e5768'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }
  function grip(c, y) { c.fillStyle = '#4a2c1a'; c.fillRect(-13, y, 26, 70); c.fillStyle = '#d9b36c'; c.beginPath(); c.arc(0, y + 84, 17, 0, TAU); c.fill(); }
  WEAPON.shortsword = function (c) { c.save(); c.scale(1.12, 0.82); WEAPON.sword(c); c.restore(); };
  WEAPON.greatsword = function (c) { c.save(); c.scale(1.3, 1.22); WEAPON.sword(c); c.restore(); };
  WEAPON.rapier = function (c) {
    poly(c, [[0, -250], [7, -200], [6, 80], [-6, 80], [-7, -200]], steel(c, -8, 8), '#2b3242', 2);
    c.strokeStyle = '#d9b36c'; c.lineWidth = 8; c.beginPath(); c.arc(0, 90, 42, 0, Math.PI); c.stroke(); c.beginPath(); c.moveTo(-62, 84); c.lineTo(62, 84); c.stroke(); c.beginPath(); c.ellipse(0, 130, 34, 55, 0, -1.4, 1.4); c.stroke(); grip(c, 92);
  };
  WEAPON.scimitar = function (c) {
    c.beginPath(); c.moveTo(-18, 76); c.quadraticCurveTo(-36, -110, 74, -228); c.quadraticCurveTo(70, -90, 22, 76); c.closePath(); c.fillStyle = steel(c, -30, 60); c.fill(); c.strokeStyle = '#2b3242'; c.lineWidth = 3; c.stroke();
    poly(c, [[-52, 72], [52, 72], [42, 94], [-42, 94]], '#d9b36c', '#6b4d12', 3); grip(c, 94);
  };
  WEAPON.sickle = function (c) {
    c.beginPath(); c.moveTo(-10, 20); c.bezierCurveTo(-60, -190, 130, -230, 150, -60); c.bezierCurveTo(100, -160, 0, -150, 18, 20); c.closePath(); c.fillStyle = steel(c, -40, 140); c.fill(); c.strokeStyle = '#2b3242'; c.lineWidth = 3; c.stroke();
    wood(c, -12, 18, 28, 160);
  };
  WEAPON.pick = function (c) {
    wood(c, -11, -170, 22, 360);
    poly(c, [[-12, -185], [60, -190], [165, -120], [70, -150], [12, -140], [-12, -140], [-80, -135], [-90, -190]], steel(c, -90, 160), '#2b3242', 4);
  };
  WEAPON.mace = function (c) {
    wood(c, -11, -100, 22, 290);
    for (var i = -2; i <= 2; i++) poly(c, [[i * 14, -110], [i * 34, -160], [i * 14, -215]], steel(c, -70, 70), '#2b3242', 3);
    c.fillStyle = steel(c, -22, 22); c.fillRect(-20, -215, 40, 115); c.fillStyle = '#d9b36c'; c.fillRect(-18, -105, 36, 20);
  };
  WEAPON.morningstar = function (c) { wood(c, -11, -110, 22, 300); c.fillStyle = '#d9b36c'; c.fillRect(-16, -125, 32, 24); spikes(c, 0, -170, 50); };
  WEAPON.flail = function (c) { wood(c, -12, 0, 24, 190); c.fillStyle = '#d9b36c'; c.fillRect(-17, -8, 34, 20); chain(c, 0, -10, 80, -130); spikes(c, 100, -168, 40); };
  WEAPON.club = function (c) {
    poly(c, [[-16, 190], [-24, 20], [-55, -130], [-35, -200], [20, -215], [56, -150], [30, 10], [16, 190]], '#7a4e2c', '#3a2212', 5);
    c.strokeStyle = 'rgba(40,22,10,.5)'; c.lineWidth = 4; [-20, 0, 18].forEach(function (x) { c.beginPath(); c.moveTo(x * 0.3, 170); c.quadraticCurveTo(x, 0, x * 1.4, -180); c.stroke(); });
  };
  WEAPON.thornclub = function (c) { WEAPON.club(c); [[-50, -140, -1], [-40, -70, -1], [46, -165, 1], [38, -90, 1], [-52, -185, -1]].forEach(function (p) { poly(c, [[p[0], p[1] - 12], [p[0] + p[2] * 34, p[1] - 8], [p[0], p[1] + 12]], '#cfd6e4', '#2b3242', 2); }); };
  WEAPON.staff = function (c) { wood(c, -12, -240, 24, 480); c.fillStyle = '#d9b36c'; [-240, -215, 200, 225].forEach(function (y) { c.fillRect(-15, y, 30, 15); }); };
  WEAPON.trident = function (c) {
    wood(c, -9, -110, 18, 340);
    [-1, 0, 1].forEach(function (k) { var x = k * 56, top = k ? -225 : -260; c.fillStyle = steel(c, x - 8, x + 8); c.fillRect(x - 7, top + 40, 14, -110 - top - 40); poly(c, [[x, top], [x + 17, top + 48], [x, top + 36], [x - 17, top + 48]], '#e6ebf4', '#2b3242', 2); });
    c.fillStyle = '#d9b36c'; c.fillRect(-66, -122, 132, 20);
  };
  WEAPON.glaive = function (c) {
    wood(c, -9, -110, 18, 350);
    c.beginPath(); c.moveTo(-10, -100); c.lineTo(-18, -200); c.quadraticCurveTo(10, -285, 58, -270); c.quadraticCurveTo(46, -190, 12, -100); c.closePath(); c.fillStyle = steel(c, -20, 55); c.fill(); c.strokeStyle = '#2b3242'; c.lineWidth = 3; c.stroke();
    c.fillStyle = '#d9b36c'; c.fillRect(-14, -112, 28, 22);
  };
  WEAPON.halberd = function (c) {
    wood(c, -9, -170, 18, 410);
    poly(c, [[0, -285], [14, -205], [-14, -205]], steel(c, -14, 14), '#2b3242', 3);
    poly(c, [[8, -205], [105, -235], [125, -160], [100, -100], [8, -130]], steel(c, 0, 125), '#2b3242', 3);
    poly(c, [[-8, -190], [-85, -170], [-8, -150]], steel(c, -85, 0), '#2b3242', 3);
  };
  WEAPON.bolt = function (c) { wood(c, -7, -80, 14, 170); poly(c, [[0, -140], [20, -76], [-20, -76]], steel(c, -20, 20), '#2b3242', 2); [-1, 1].forEach(function (k) { poly(c, [[k * 6, 40], [k * 30, 92], [k * 6, 90]], '#b8392f'); }); };
  WEAPON.dart = function (c) { poly(c, [[0, -130], [9, -40], [-9, -40]], steel(c, -9, 9), '#2b3242', 2); wood(c, -10, -40, 20, 90); [-1, 1].forEach(function (k) { poly(c, [[k * 8, 30], [k * 42, 100], [k * 6, 80]], '#3f6fb5'); }); };
  WEAPON.needle = function (c) { c.fillStyle = '#cbb27a'; c.fillRect(-3, -110, 6, 180); poly(c, [[0, -140], [6, -108], [-6, -108]], '#e6ebf4'); poly(c, [[-14, 70], [0, 30], [14, 70], [0, 100]], '#6fbf4a'); };
  WEAPON.bullet = function (c) {
    var g = c.createLinearGradient(0, -30, 0, 260); g.addColorStop(0, 'rgba(255,230,160,.95)'); g.addColorStop(1, 'rgba(255,150,40,0)'); poly(c, [[-10, -20], [10, -20], [2, 260], [-2, 260]], g);
    c.fillStyle = '#b7bdc9'; c.beginPath(); c.arc(0, -30, 20, 0, TAU); c.fill(); c.strokeStyle = '#3e424b'; c.lineWidth = 3; c.stroke();
  };

  function cracks(cx, cy, len, n) {
    var out = [];
    for (var i = 0; i < n; i++) {
      var a = i / n * TAU + rnd(-0.2, 0.2), p = [[cx, cy]], x = cx, y = cy;
      for (var k = 0; k < 6; k++) { a += rnd(-0.45, 0.45); x += Math.cos(a) * len / 6; y += Math.sin(a) * len / 6; p.push([x, y]); }
      out.push(p);
    }
    return out;
  }
  function path(c, p, upto) {
    c.beginPath(); c.moveTo(p[0][0], p[0][1]);
    for (var i = 1; i < p.length && i <= upto; i++) c.lineTo(p[i][0], p[i][1]);
    c.stroke();
  }
  function bolt(x0, y0, x1, y1, jag) {
    var pts = [[x0, y0], [x1, y1]];
    for (var d = 0; d < 6; d++) {
      var next = [pts[0]];
      for (var i = 1; i < pts.length; i++) { next.push([(pts[i - 1][0] + pts[i][0]) / 2 + rnd(-jag, jag), (pts[i - 1][1] + pts[i][1]) / 2 + rnd(-jag, jag) * 0.4], pts[i]); }
      pts = next; jag *= 0.55;
    }
    return pts;
  }

  /* ---------- Effekte: jeweils (W,H) -> {dur, hit, draw(c,t), snd} ---------- */
  function melee(kind) {
    return function (W, H, miss) {
      var cx = W / 2, cy = H * 0.45, S = Math.min(W, H) / 620, HIT = 0.5;
      var ranged = /^(arrow|stone|spear|bolt|dart|needle|bullet)$/.test(kind);
      var blunt = /^(hammer|mace|morningstar|flail|club|thornclub|staff)$/.test(kind), heavy = blunt || /^(axe|greatsword|halberd|pick)$/.test(kind);
      var cr = cracks(cx, cy, Math.min(W, H) * 0.34, 9), sp = [];
      for (var i = 0; i < 46; i++) { var a = rnd(0, TAU), v = rnd(200, 900) * S; sp.push([Math.cos(a) * v, Math.sin(a) * v, rnd(2, 5)]); }
      return {
        dur: miss ? 1.3 : 1.7, hitAt: HIT,
        snd: function () { sound(kind === 'bullet' ? 'boom' : /arrow|bolt|needle/.test(kind) ? 'twang' : 'whoosh', 0.05); if (miss) sound('miss', 0.3); else sound(blunt || kind === 'stone' ? 'thud' : 'clang', HIT); if (!miss && kind !== 'stone') sound('thud', HIT); },
        shake: miss ? 0 : (heavy ? 26 : 16),
        draw: function (c, t) {
          var p = clamp(t / HIT), x, y, rot, scale = S * 1.15, after = t - HIT;
          function at(pp) {
            if (ranged) {
              var e = pp, x0 = -250 * S, y0 = H * 0.8, x1 = miss ? W + 300 * S : cx, y1 = miss ? H * 0.06 : cy;
              var xx = x0 + (x1 - x0) * e, yy = y0 + (y1 - y0) * e - Math.sin(e * Math.PI) * H * 0.1;
              var ang = Math.atan2((y1 - y0) - Math.cos(e * Math.PI) * Math.PI * H * 0.1, x1 - x0) + Math.PI / 2;
              if (kind === 'stone') ang = e * 14;
              return [xx, yy, ang];
            }
            /* Nahkampf: ausholen und durchziehen */
            var k = Math.pow(pp, 2.4), rr = -2.1 + k * (miss ? 4.6 : 2.9);
            var px = cx - Math.min(W, 900) * 0.14 + (miss ? k * W * 0.12 : 0), py = cy + 170 * S - (miss ? k * 210 * S : 0);
            return [px + Math.sin(rr) * 170 * S, py - Math.cos(rr) * 170 * S, rr];
          }
          if (kind === 'bullet' && t < 0.3) { glow(c, W * 0.04, H * 0.78, 260 * S, '255,200,90', 1 - t / 0.3); for (var sm = 0; sm < 6; sm++) glow(c, W * 0.06 + sm * 24 * S, H * 0.76 - sm * 10 * S, (40 + t * 260) * S, '190,190,200', 0.3 * (1 - t / 0.3)); }
          var flying = miss ? clamp(t / (HIT * 1.9)) : p;
          if (ranged || after < 0.95 || miss) {
            for (var g = 4; g >= 0; g--) {
              var tt = flying - g * 0.045; if (tt < 0) continue;
              if (!miss && after >= 0 && g) continue;
              var P = at(tt); x = P[0]; y = P[1]; rot = P[2];
              c.save(); c.translate(x, y); c.rotate(rot); c.scale(scale, scale);
              c.globalAlpha = g ? 0.13 * (5 - g) / 4 : miss ? 1 - clamp((t - 0.8) / 0.4) : 1 - clamp((after - 0.6) / 0.35) * (ranged ? 0 : 1);
              if (ranged && after > 0.9) c.globalAlpha *= 1 - clamp((after - 0.9) / 0.3);
              c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = g ? 0 : 24;
              WEAPON[kind](c); c.restore();
            }
          }
          if (!miss && after >= 0) {
            var f = clamp(after / 0.6);
            glow(c, cx, cy, 420 * S * out3(f), '255,236,190', (1 - f) * 0.9);
            /* Schnittspur */
            if (/sword|rapier|scimitar|sickle|dagger|axe|glaive|halberd/.test(kind)) {
              c.save(); c.translate(cx, cy); c.rotate(-0.55); c.globalAlpha = 1 - clamp(after / 0.7);
              var L = Math.min(W, H) * 0.62 * out3(after / 0.12);
              poly(c, [[-L, 0], [0, -14 * S], [L, 0], [0, 14 * S]], '#ffffff'); c.restore();
            }
            c.strokeStyle = 'rgba(255,240,210,' + (1 - clamp((after - 0.4) / 0.7)) + ')'; c.lineWidth = blunt ? 4 : 2;
            if (blunt || kind === 'stone' || kind === 'bullet' || kind === 'pick') cr.forEach(function (l) { path(c, l, Math.floor(out3(after / 0.25) * 6)); });
            sp.forEach(function (s) {
              if (after > 0.7) return;
              c.strokeStyle = 'rgba(255,' + Math.round(230 - after * 200) + ',120,' + (1 - after / 0.7) + ')'; c.lineWidth = s[2];
              var x2 = cx + s[0] * after, y2 = cy + s[1] * after + 600 * S * after * after;
              c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 - s[0] * 0.035, y2 - s[1] * 0.035); c.stroke();
            });
          }
        }
      };
    };
  }

  function whip(W, H, miss) {
    var cx = W / 2, cy = H * 0.45, S = Math.min(W, H) / 620;
    return {
      dur: 1.4, hitAt: 0.45, shake: miss ? 0 : 14,
      snd: function () { sound('whoosh', 0.05); if (miss) sound('miss', 0.35); else { sound('zap', 0.45); } },
      draw: function (c, t) {
        var k = out3(t / 0.45), fade = 1 - clamp((t - 0.95) / 0.45), tx = miss ? W * 0.86 : cx, ty = miss ? H * 0.22 : cy;
        var x0 = W * 0.04, y0 = H * 0.82, pts = [];
        for (var i = 0; i <= 60; i++) {
          var u = i / 60 * k, wave = Math.sin(u * 9 - t * 16) * (1 - u) * 130 * S * (1 - clamp(t / 0.6) * 0.6);
          pts.push([x0 + (tx - x0) * u + wave * 0.5, y0 + (ty - y0) * u - Math.sin(u * Math.PI) * H * 0.22 + wave]);
        }
        c.globalAlpha = fade; c.lineCap = 'round';
        for (var j = 1; j < pts.length; j++) { c.strokeStyle = j % 4 < 2 ? '#7a4a26' : '#9b6434'; c.lineWidth = (20 - j * 0.29) * S + 1; c.beginPath(); c.moveTo(pts[j - 1][0], pts[j - 1][1]); c.lineTo(pts[j][0], pts[j][1]); c.stroke(); }
        c.strokeStyle = '#d9b36c'; c.lineWidth = 30 * S; c.beginPath(); c.moveTo(x0 - 60 * S, y0 + 45 * S); c.lineTo(x0, y0); c.stroke();
        var a = t - 0.45;
        if (!miss && a >= 0 && a < 0.5) {
          glow(c, cx, cy, 260 * S, '255,240,200', 1 - a / 0.5); c.strokeStyle = 'rgba(255,250,230,' + (1 - a / 0.5) + ')'; c.lineWidth = 6 * S;
          for (var n = 0; n < 12; n++) { var an = n / 12 * TAU, r0 = (30 + a * 300) * S, r1 = r0 + (n % 2 ? 50 : 100) * S; c.beginPath(); c.moveTo(cx + Math.cos(an) * r0, cy + Math.sin(an) * r0); c.lineTo(cx + Math.cos(an) * r1, cy + Math.sin(an) * r1); c.stroke(); }
        }
        c.globalAlpha = 1;
      }
    };
  }

  function net(W, H, miss) {
    var cx = W / 2, cy = H * 0.45, M = Math.min(W, H);
    return {
      dur: 1.8, hitAt: 0.55, shake: miss ? 0 : 8,
      snd: function () { sound('whoosh', 0.05); sound(miss ? 'miss' : 'thud', miss ? 0.35 : 0.55); },
      draw: function (c, t) {
        var p = out3(t / 0.55), x = miss ? -M * 0.3 + p * (W + M * 0.6) : W * 0.1 + (cx - W * 0.1) * p, y = miss ? H * 0.7 - p * H * 0.55 : H * 0.9 + (cy - H * 0.9) * p;
        var R = M * (0.08 + 0.3 * p), squeeze = miss ? 1 : 1 - 0.22 * out3((t - 0.55) / 0.4);
        c.save(); c.translate(x, y); c.rotate((1 - p) * 5); c.scale(squeeze, squeeze); c.globalAlpha = 1 - clamp((t - 1.35) / 0.45);
        c.strokeStyle = '#d8c39a'; c.lineWidth = 4;
        for (var i = 0; i < 12; i++) { var a = i / 12 * TAU; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * R, Math.sin(a) * R); c.stroke(); }
        for (var k = 1; k <= 4; k++) { c.beginPath(); for (var j = 0; j <= 12; j++) { var b = j / 12 * TAU, rr = R * k / 4; if (j) c.quadraticCurveTo(Math.cos(b - TAU / 24) * rr * 0.82, Math.sin(b - TAU / 24) * rr * 0.82, Math.cos(b) * rr, Math.sin(b) * rr); else c.moveTo(rr, 0); } c.stroke(); }
        for (var m = 0; m < 12; m += 2) { var d = m / 12 * TAU; c.fillStyle = '#8b8f98'; c.beginPath(); c.arc(Math.cos(d) * R, Math.sin(d) * R, 11, 0, TAU); c.fill(); }
        c.restore();
      }
    };
  }

  function frost(W, H, miss) {
    var cx = W / 2, cy = H * 0.45, ferns = [], M = Math.min(W, H);
    function fern(x, y, a, len, depth, delay) {
      var x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
      ferns.push([x, y, x2, y2, delay, depth]);
      if (depth > 0) for (var k = 1; k <= 3; k++) { var bx = x + (x2 - x) * k / 4, by = y + (y2 - y) * k / 4; fern(bx, by, a - 0.9, len * 0.42, depth - 1, delay + k * 0.09); fern(bx, by, a + 0.9, len * 0.42, depth - 1, delay + k * 0.09); }
    }
    var reach = miss ? 0.12 : 0.34;
    for (var i = 0; i < 22; i++) {
      var side = i % 4, q = rnd(0.02, 0.98);
      var x = side === 0 ? q * W : side === 1 ? W : side === 2 ? q * W : 0, y = side === 0 ? 0 : side === 1 ? q * H : side === 2 ? H : q * H;
      fern(x, y, Math.atan2(cy - y, cx - x) + rnd(-0.5, 0.5), M * reach * rnd(0.6, 1.1), 2, rnd(0, 0.35));
    }
    var flakes = []; for (var j = 0; j < 90; j++) flakes.push([rnd(0, W), rnd(-H, H), rnd(1.5, 4.5), rnd(40, 160)]);
    return {
      dur: miss ? 1.6 : 2.8, hitAt: 0.5, shake: 0,
      snd: function () { sound('whoosh'); sound(miss ? 'miss' : 'ice', 0.3); },
      draw: function (c, t) {
        var fade = 1 - clamp((t - (this.dur - 0.6)) / 0.6), grow = out3(t / 1.1);
        c.globalAlpha = fade;
        var g = c.createRadialGradient(cx, cy, M * (0.75 - grow * (miss ? 0.1 : 0.5)), cx, cy, Math.max(W, H) * 0.75);
        g.addColorStop(0, 'rgba(160,215,255,0)'); g.addColorStop(0.55, 'rgba(160,215,255,' + 0.35 * grow + ')'); g.addColorStop(1, 'rgba(230,246,255,' + 0.92 * grow + ')');
        c.fillStyle = g; c.fillRect(0, 0, W, H);
        c.lineCap = 'round';
        ferns.forEach(function (f) {
          var k = clamp((t - f[4]) / 0.45); if (!k) return;
          c.strokeStyle = 'rgba(235,250,255,' + (0.5 + f[5] * 0.2) + ')'; c.lineWidth = 1 + f[5] * 1.8;
          c.beginPath(); c.moveTo(f[0], f[1]); c.lineTo(f[0] + (f[2] - f[0]) * k, f[1] + (f[3] - f[1]) * k); c.stroke();
        });
        flakes.forEach(function (f) { c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(f[0] + Math.sin(t * 2 + f[1]) * 18, (f[1] + f[3] * t + H) % H, f[2], 0, TAU); c.fill(); });
        if (!miss && t > 0.5) {
          var s = out3((t - 0.5) / 0.3);
          for (var i = 0; i < 9; i++) {
            var a = i / 9 * TAU + 0.3, len = M * (0.11 + (i % 3) * 0.045) * s;
            c.save(); c.translate(cx, cy); c.rotate(a);
            poly(c, [[0, 0], [len * 0.45, -len * 0.15], [len, 0], [len * 0.45, len * 0.15]], 'rgba(180,228,255,.75)', '#f2fbff', 2);
            c.restore();
          }
          glow(c, cx, cy, M * 0.35, '190,235,255', (1 - clamp((t - 0.5) / 0.8)) * 0.9);
        }
        c.globalAlpha = 1;
      }
    };
  }

  function fire(W, H, miss) {
    var cx = W / 2, cy = H * 0.45, M = Math.min(W, H), parts = [];
    for (var i = 0; i < 240; i++) parts.push([rnd(0, W), rnd(0.3, 1.5), rnd(14, 52), rnd(0, 9)]);
    var burst = []; for (var j = 0; j < 110; j++) { var a = rnd(0, TAU), v = rnd(60, M * 0.9); burst.push([Math.cos(a) * v, Math.sin(a) * v, rnd(10, 42)]); }
    return {
      dur: miss ? 1.4 : 2.4, hitAt: 0.55, shake: miss ? 0 : 20,
      snd: function () { sound('fire'); if (!miss) sound('boom', 0.55); else sound('miss', 0.35); },
      draw: function (c, t) {
        var fade = 1 - clamp((t - (this.dur - 0.6)) / 0.6);
        c.globalCompositeOperation = 'lighter';
        /* Feuerball im Anflug */
        if (t < 0.55 || miss) {
          var p = clamp(t / (miss ? 1.1 : 0.55)), x = -100 + p * (miss ? W + 250 : cx + 100), y = miss ? H * 0.85 - p * H * 0.9 : H * 0.85 - p * (H * 0.85 - cy);
          for (var k = 14; k >= 0; k--) glow(c, x - k * 17, y + k * (miss ? 13 : 6), (70 - k * 3.4), k < 3 ? '255,240,180' : '255,' + (150 - k * 8) + ',30', (1 - k / 16) * fade);
        }
        if (!miss && t >= 0.55) {
          var u = t - 0.55, e = out3(u / 0.7);
          burst.forEach(function (b) { glow(c, cx + b[0] * e, cy + b[1] * e - u * 60, b[2] * (1.4 - e * 0.6), '255,' + Math.round(200 - e * 150) + ',30', 1 - clamp(u / 1.1)); });
          glow(c, cx, cy, M * 0.55, '255,190,70', 1 - clamp(u / 0.6));
          /* Flammen vom unteren Rand */
          var rise = out3(u / 0.5) * fade;
          parts.forEach(function (p) {
            var life = (u * p[1] + p[3]) % 1, y = H + 20 - life * H * 0.38 * p[1] * rise;
            glow(c, p[0] + Math.sin(t * 5 + p[3]) * 14, y, p[2] * (1 - life * 0.7), '255,' + Math.round(180 - life * 140) + ',20', (1 - life) * 0.8 * rise);
          });
        }
        c.globalCompositeOperation = 'source-over';
      }
    };
  }

  function lightning(W, H, miss) {
    var cx = miss ? W * 0.82 : W / 2, cy = H * (miss ? 0.7 : 0.48), frames = [];
    for (var i = 0; i < 9; i++) frames.push([bolt(rnd(W * 0.3, W * 0.7), -20, cx, cy, 110), bolt(cx, cy, rnd(0, W), rnd(H * 0.6, H), 70), bolt(cx, cy, rnd(0, W), rnd(0, H), 60), bolt(cx, cy, rnd(0, W), rnd(H * 0.3, H), 60)]);
    return {
      dur: 1.6, hitAt: 0.12, shake: miss ? 6 : 24,
      snd: function () { sound('zap', 0.08); if (miss) sound('miss', 0.4); },
      draw: function (c, t) {
        if (t < 0.1) return;
        var flash = Math.max(0, 1 - (t - 0.1) * 5) + (t > 0.45 && t < 0.55 ? 0.5 : 0);
        c.fillStyle = 'rgba(205,232,255,' + flash * (miss ? 0.25 : 0.7) + ')'; c.fillRect(0, 0, W, H);
        if (t > 1.1) return;
        var f = frames[Math.floor(t * 14) % frames.length];
        c.lineJoin = 'round'; c.shadowColor = '#59c7ff'; c.shadowBlur = 30;
        f.forEach(function (p, i) {
          if (miss && i) return;
          c.strokeStyle = 'rgba(140,210,255,.9)'; c.lineWidth = i ? 4 : 13; path(c, p, p.length);
          c.strokeStyle = '#fff'; c.lineWidth = i ? 1.5 : 4; path(c, p, p.length);
        });
        c.shadowBlur = 0;
        glow(c, cx, cy, 240, '150,220,255', 0.8 * (1 - t / 1.1));
      }
    };
  }

  function rings(col, snd, opt) {
    opt = opt || {};
    return function (W, H, miss) {
      var cx = W / 2, cy = H * 0.45, M = Math.max(W, H);
      return {
        dur: 1.6, hitAt: 0.15, shake: miss ? 0 : (opt.shake || 0),
        snd: function () { sound(miss ? 'miss' : snd); },
        draw: function (c, t) {
          if (!miss) glow(c, cx, cy, M * 0.5, col, 0.55 * (1 - clamp(t / 1.2)));
          for (var i = 0; i < 6; i++) {
            var k = clamp((t - i * 0.13) / 0.9); if (!k || k >= 1) continue;
            c.strokeStyle = 'rgba(' + col + ',' + (1 - k) * (miss ? 0.45 : 1) + ')'; c.lineWidth = 14 * (1 - k) + 2;
            c.beginPath();
            for (var a = 0; a <= 90; a++) { var an = a / 90 * TAU, r = out3(k) * M * (miss ? 0.2 : 0.55) + (opt.wobble ? Math.sin(an * 9 + t * 14) * 16 : 0); var x = cx + Math.cos(an) * r, y = cy + Math.sin(an) * r; if (a) c.lineTo(x, y); else c.moveTo(x, y); }
            c.stroke();
          }
        }
      };
    };
  }

  function force(W, H, miss) {
    var cx = W / 2, cy = H * 0.45, d = [];
    for (var i = 0; i < 5; i++) d.push({ x: i % 2 ? W + 40 : -40, y: H * (0.55 + i * 0.09), bx: rnd(W * 0.2, W * 0.8), by: rnd(-H * 0.2, H * 0.35), t0: i * 0.1 });
    return {
      dur: 1.8, hitAt: 0.75, shake: miss ? 0 : 10,
      snd: function () { sound('dart'); sound(miss ? 'miss' : 'thud', 0.75); },
      draw: function (c, t) {
        c.globalCompositeOperation = 'lighter';
        d.forEach(function (o) {
          var tx = miss ? o.x < 0 ? W + 100 : -100 : cx, ty = miss ? H * 0.1 : cy;
          for (var k = 16; k >= 0; k--) {
            var p = (t - o.t0 - k * 0.012) / 0.75; if (p < 0 || p > 1) continue;
            var q = 1 - p, x = q * q * o.x + 2 * q * p * o.bx + p * p * tx, y = q * q * o.y + 2 * q * p * o.by + p * p * ty;
            glow(c, x, y, 34 - k * 1.7, k ? '150,110,255' : '235,225,255', 1 - k / 18);
          }
          var hit = t - o.t0 - 0.75;
          if (!miss && hit > 0) glow(c, cx, cy, 90 + hit * 260, '170,130,255', Math.max(0, 0.8 - hit * 1.6));
        });
        c.globalCompositeOperation = 'source-over';
      }
    };
  }

  /* Partikel-Effekte: Säure, Gift, nekrotisch, gleißend, Heilung */
  function motes(o) {
    return function (W, H, miss) {
      var cx = W / 2, cy = H * 0.45, M = Math.min(W, H), p = [];
      for (var i = 0; i < 80; i++) p.push([rnd(0, 1), rnd(0, 1), rnd(0, 1), rnd(0, TAU)]);
      return {
        dur: 2.2, hitAt: 0.4, shake: 0,
        snd: function () { sound(miss ? 'miss' : o.snd); },
        draw: function (c, t) {
          var fade = (1 - clamp((t - 1.6) / 0.6)) * clamp(t / 0.25) * (miss ? 0.35 : 1);
          c.globalAlpha = fade;
          if (o.kind === 'acid') {
            p.slice(0, 34).forEach(function (a) {
              var x = a[0] * W, len = out3((t - a[2] * 0.5) / 1.4) * H * (0.1 + a[1] * 0.45), w = 7 + a[2] * 14;
              c.fillStyle = 'rgba(150,230,40,.8)'; c.fillRect(x - w / 2, 0, w, len); c.beginPath(); c.arc(x, len, w * 0.8, 0, TAU); c.fill();
            });
          } else if (o.kind === 'poison' || o.kind === 'necrotic') {
            var col = o.kind === 'poison' ? '110,200,60' : '40,0,60';
            p.forEach(function (a) {
              var an = a[3] + t * (a[2] - 0.5) * 2, r = (o.kind === 'necrotic' ? 1.1 - out3(t / 1.8) * a[1] : a[1] * out3(t / 1.2)) * M * 0.55;
              glow(c, cx + Math.cos(an) * r, cy + Math.sin(an) * r, 40 + a[2] * 80, col, 0.5);
            });
            if (o.kind === 'necrotic') { c.strokeStyle = 'rgba(190,120,255,.8)'; c.lineWidth = 3; p.slice(0, 12).forEach(function (a) { c.beginPath(); c.moveTo(cx, cy); c.quadraticCurveTo(cx + Math.cos(a[3] + t) * M * 0.25, cy + Math.sin(a[3] + t) * M * 0.25, cx + Math.cos(a[3]) * M * 0.4 * out3(t), cy + Math.sin(a[3]) * M * 0.4 * out3(t)); c.stroke(); }); }
          } else if (o.kind === 'radiant') {
            c.globalCompositeOperation = 'lighter';
            for (var i = 0; i < 7; i++) {
              var x = cx + (i - 3) * M * 0.09, w = (14 + (i % 3) * 16) * out3(t / 0.5);
              var g = c.createLinearGradient(x - w, 0, x + w, 0); g.addColorStop(0, 'rgba(255,220,120,0)'); g.addColorStop(0.5, 'rgba(255,240,190,.7)'); g.addColorStop(1, 'rgba(255,220,120,0)');
              c.fillStyle = g; c.fillRect(x - w, 0, w * 2, cy + M * 0.2);
            }
            glow(c, cx, cy + M * 0.2, M * 0.45, '255,230,150', 0.8);
          } else { /* Heilung */
            c.globalCompositeOperation = 'lighter';
            glow(c, cx, H, M * 0.8, '80,220,130', 0.4);
            p.forEach(function (a) {
              var y = H - ((t * (0.25 + a[1] * 0.45) + a[2]) % 1) * H, x = a[0] * W + Math.sin(t * 3 + a[3]) * 20, s = 5 + a[2] * 9;
              glow(c, x, y, s * 3, '110,255,160', 0.6);
              c.fillStyle = '#e4ffe9'; c.fillRect(x - s, y - s / 4, s * 2, s / 2); c.fillRect(x - s / 4, y - s, s / 2, s * 2);
            });
          }
          c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
        }
      };
    };
  }

  function shield(W, H) {
    var cx = W / 2, cy = H * 0.45, R = Math.min(W, H) * 0.34;
    function hex(c, x, y, r) { var p = []; for (var i = 0; i < 6; i++) { var a = i / 6 * TAU; p.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } poly(c, p, null, c.strokeStyle, c.lineWidth); }
    return {
      dur: 1.9, hitAt: 0.3, shake: 0,
      snd: function () { sound('bell'); },
      draw: function (c, t) {
        var k = out3(t / 0.5), fade = 1 - clamp((t - 1.3) / 0.6);
        c.globalAlpha = fade;
        glow(c, cx, cy, R * 1.5 * k, '120,200,255', 0.4);
        var h = R * 0.17;
        for (var q = -5; q <= 5; q++) for (var r = -6; r <= 6; r++) {
          var x = q * h * 1.5, y = (r + q / 2) * h * 1.732, d = Math.sqrt(x * x + y * y); if (d > R * k) continue;
          c.strokeStyle = 'rgba(180,230,255,' + (0.25 + 0.7 * Math.max(0, Math.sin(d / 40 - t * 9))) + ')'; c.lineWidth = 2;
          hex(c, cx + x, cy + y, h * 0.96);
        }
        c.strokeStyle = '#d9f2ff'; c.lineWidth = 5; c.beginPath(); c.arc(cx, cy, R * k, 0, TAU); c.stroke();
        c.globalAlpha = 1;
      }
    };
  }

  function arcane(W, H) {
    var cx = W / 2, cy = H * 0.45, R = Math.min(W, H) * 0.3;
    return {
      dur: 2, hitAt: 0.3, shake: 0,
      snd: function () { sound('magic'); },
      draw: function (c, t) {
        var k = out3(t / 0.6), fade = 1 - clamp((t - 1.4) / 0.6);
        c.save(); c.translate(cx, cy); c.globalAlpha = fade;
        glow(c, 0, 0, R * 1.6, '143,216,242', 0.35 * k);
        c.strokeStyle = '#bfe9ff'; c.shadowColor = '#8fd8f2'; c.shadowBlur = 18;
        [1, 0.82, 0.45].forEach(function (s, i) { c.lineWidth = i ? 2 : 4; c.beginPath(); c.arc(0, 0, R * s * k, -t * 2 * (i % 2 ? -1 : 1), -t * 2 * (i % 2 ? -1 : 1) + TAU * k); c.stroke(); });
        [0, 1].forEach(function (s) { c.save(); c.rotate(t * 0.9 + s * Math.PI / 3); var p = []; for (var i = 0; i < 3; i++) { var a = i / 3 * TAU; p.push([Math.cos(a) * R * 0.82 * k, Math.sin(a) * R * 0.82 * k]); } poly(c, p, null, '#d9b36c', 2.5); c.restore(); });
        for (var i = 0; i < 12; i++) { c.save(); c.rotate(i / 12 * TAU - t * 1.2); c.translate(0, -R * 0.91 * k); c.beginPath(); c.moveTo(-6, 8); c.lineTo(i % 3 - 1, -9); c.lineTo(7, 5); c.moveTo(-5, -2); c.lineTo(5, i % 2 ? 2 : -4); c.stroke(); c.restore(); }
        c.restore();
      }
    };
  }

  var FX = {
    whip: whip, net: net,
    'Kälte': frost, 'Feuer': fire, 'Blitz': lightning, 'Schall': rings('200,210,255', 'boom', { shake: 22 }), 'Energie': force,
    'Psychisch': rings('230,110,220', 'psy', { wobble: true }),
    'Säure': motes({ kind: 'acid', snd: 'bubble' }), 'Gift': motes({ kind: 'poison', snd: 'bubble' }), 'Nekrotisch': motes({ kind: 'necrotic', snd: 'dark' }),
    'Gleißend': motes({ kind: 'radiant', snd: 'heal' }), heal: motes({ kind: 'heal', snd: 'heal' }), shield: shield, arcane: arcane
  };

  ['sword', 'shortsword', 'greatsword', 'rapier', 'scimitar', 'sickle', 'dagger', 'axe', 'pick', 'hammer', 'mace', 'morningstar', 'flail', 'club', 'thornclub', 'staff', 'spear', 'trident', 'glaive', 'halberd', 'arrow', 'bolt', 'dart', 'needle', 'bullet', 'stone'].forEach(function (k) { FX[k] = melee(k); });

  /* Welche Waffenanimation passt? */
  function weaponKind(name, type) {
    var n = String(name).toLowerCase();
    var rules = [[/netz/, 'net'], [/peitsche/, 'whip'], [/muskete|pistole|büchse|gewehr/, 'bullet'], [/armbrust/, 'bolt'], [/blasrohr/, 'needle'], [/wurfpfeil/, 'dart'], [/bogen|pfeil/, 'arrow'], [/schleuder/, 'stone'],
      [/dreizack/, 'trident'], [/glefe/, 'glaive'], [/hellebarde/, 'halberd'], [/speer|lanze|pike/, 'spear'], [/picke/, 'pick'], [/axt|hacke|beil/, 'axe'], [/dolch|messer/, 'dagger'], [/sichel/, 'sickle'],
      [/rapier|degen/, 'rapier'], [/säbel|krumm/, 'scimitar'], [/zweihandschwert/, 'greatsword'], [/kurzschwert/, 'shortsword'], [/schwert/, 'sword'],
      [/morgenstern/, 'morningstar'], [/flegel/, 'flail'], [/kolben/, 'mace'], [/dornen/, 'thornclub'], [/knüppel|keule/, 'club'], [/stab|stecken/, 'staff'], [/hammer/, 'hammer']];
    for (var i = 0; i < rules.length; i++) if (rules[i][0].test(n)) return rules[i][1];
    return /wucht/i.test(type || '') ? 'club' : /stich/i.test(type || '') ? 'dagger' : 'sword';
  }

  var current = null;
  /* outcome: 'hit' | 'miss' | 'kill' */
  function play(kind, outcome, opt) {
    opt = opt || {};
    if (current) current();
    if (opt.sound !== false) unlock();
    var miss = outcome === 'miss', kill = outcome === 'kill';
    var wrap = document.createElement('div'); wrap.className = 'fx-stage'; wrap.setAttribute('aria-hidden', 'true');
    var cv = document.createElement('canvas'); wrap.appendChild(cv);
    var text = document.createElement('div'); text.className = 'fx-word ' + outcome; text.textContent = opt.word || (miss ? 'Daneben!' : kill ? 'Getötet!' : 'Treffer!');
    if (opt.word !== '') wrap.appendChild(text);
    document.body.appendChild(wrap);
    var W = wrap.clientWidth, H = wrap.clientHeight, dpr = Math.min(1.5, window.devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr;
    var c = cv.getContext('2d'), e = (FX[kind] || FX.arcane)(W, H, miss);
    var killAt = e.hitAt + 0.35, total = kill ? Math.max(e.dur, killAt + 1.8) : e.dur;
    text.style.animationDelay = (kill ? killAt : e.hitAt) + 's';
    if (opt.sound !== false) { e.snd(); if (kill) sound('kill', killAt); }
    var cr = kill ? cracks(W / 2, H * 0.45, Math.max(W, H) * 0.6, 13) : null, shards = [];
    if (kill) for (var i = 0; i < 70; i++) { var a = rnd(0, TAU), v = rnd(150, 900); shards.push([Math.cos(a) * v, Math.sin(a) * v, rnd(8, 30), rnd(-8, 8)]); }
    var start = null, raf = 0, done = false;
    function finish() {
      if (done) return; done = true; cancelAnimationFrame(raf); wrap.remove(); if (current === finish) current = null;
      if (opt.done) opt.done();
    }
    current = finish;
    wrap.addEventListener('pointerdown', finish);
    function frame(ts) {
      if (start === null) start = ts;
      var t = (ts - start) / 1000;
      if (t >= total) { finish(); return; }
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
      c.fillStyle = 'rgba(6,9,18,' + 0.62 * clamp(t / 0.2) * (1 - clamp((t - (total - 0.35)) / 0.35)) + ')'; c.fillRect(0, 0, W, H);
      var sh = e.shake, since = t - e.hitAt;
      if (kill && t >= killAt) { sh = 30; since = t - killAt; }
      if (sh && since > 0 && since < 0.45) { var m = sh * (1 - since / 0.45); c.translate(rnd(-m, m), rnd(-m, m)); }
      if (t < e.dur) { c.save(); e.draw(c, t); c.restore(); }
      if (kill && t >= killAt) {
        var k = t - killAt, fade = 1 - clamp((t - (total - 0.5)) / 0.5);
        var g = c.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.15, W / 2, H * 0.45, Math.max(W, H) * 0.75);
        g.addColorStop(0, 'rgba(120,0,10,0)'); g.addColorStop(1, 'rgba(150,6,14,' + 0.85 * fade * out3(k / 0.25) + ')');
        c.fillStyle = g; c.fillRect(-40, -40, W + 80, H + 80);
        c.strokeStyle = 'rgba(255,225,220,' + 0.9 * fade + ')'; c.lineWidth = 3;
        cr.forEach(function (l) { path(c, l, Math.floor(out3(k / 0.2) * 6)); });
        if (k < 1.2) shards.forEach(function (s) {
          c.save(); c.translate(W / 2 + s[0] * k, H * 0.45 + s[1] * k + 700 * k * k); c.rotate(s[3] * k); c.globalAlpha = 1 - k / 1.2;
          poly(c, [[-s[2], -s[2] * 0.4], [s[2], 0], [-s[2] * 0.3, s[2] * 0.7]], kind === 'Kälte' ? '#d8f3ff' : '#c9303a'); c.restore();
        });
      }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
  }

  window.WizFx = { play: play, unlock: unlock, sound: sound, weaponKind: weaponKind, kinds: Object.keys(FX),
    add: function (k, f) { FX[k] = f; }, stop: function () { if (current) current(); },
    kit: { SND: SND, sound: sound, tone: tone, noise: noise, rnd: rnd, clamp: clamp, out3: out3, glow: glow, poly: poly } };
})();
