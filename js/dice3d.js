/* 3D-Würfel auf einem Canvas, ohne Abhängigkeiten. */
(function () {
  'use strict';
  var PHI = (1 + Math.sqrt(5)) / 2;

  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function mul(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(a) { var l = Math.sqrt(dot(a, a)) || 1; return mul(a, 1 / l); }
  function mean(pts) { return mul(pts.reduce(add, [0, 0, 0]), 1 / pts.length); }

  /* Quaternionen [w,x,y,z] */
  function qAxis(axis, ang) { var a = norm(axis), s = Math.sin(ang / 2); return [Math.cos(ang / 2), a[0] * s, a[1] * s, a[2] * s]; }
  function qMul(a, b) {
    return [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
      a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
      a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
      a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
  }
  function qRot(q, v) {
    var u = [q[1], q[2], q[3]], t = mul(cross(u, v), 2);
    return add(add(v, mul(t, q[0])), cross(u, t));
  }

  /* Fläche: Ecken im Umlaufsinn von außen gesehen ordnen */
  function order(verts, idx) {
    var pts = idx.map(function (i) { return verts[i]; }), c = mean(pts), n = norm(c);
    var u = norm(sub(pts[0], c)), v = cross(n, u);
    return idx.slice().sort(function (a, b) {
      var pa = sub(verts[a], c), pb = sub(verts[b], c);
      return Math.atan2(dot(pa, v), dot(pa, u)) - Math.atan2(dot(pb, v), dot(pb, u));
    });
  }
  function scaleToUnit(s) {
    var r = Math.max.apply(null, s.v.map(function (p) { return Math.sqrt(dot(p, p)); }));
    s.v = s.v.map(function (p) { return mul(p, 1 / r); });
    return s;
  }
  function icosa() {
    var v = [];
    [-1, 1].forEach(function (a) { [-PHI, PHI].forEach(function (b) { v.push([0, a, b], [a, b, 0], [b, 0, a]); }); });
    var f = [], n = v.length;
    function edge(i, j) { var d = sub(v[i], v[j]); return Math.abs(dot(d, d) - 4) < 0.01; }
    for (var i = 0; i < n; i++) for (var j = i + 1; j < n; j++) for (var k = j + 1; k < n; k++)
      if (edge(i, j) && edge(j, k) && edge(i, k)) f.push([i, j, k]);
    return { v: v, f: f };
  }
  function build(sides) {
    var s;
    if (sides === 4) s = { v: [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]], f: [[0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3]] };
    else if (sides === 6) s = { v: [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], f: [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [0, 3, 7, 4]] };
    else if (sides === 8) s = { v: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], f: [[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]] };
    else if (sides === 10 || sides === 100) {
      var h = 1.15, c36 = Math.cos(Math.PI / 5), c = h * (1 - c36) / (1 + c36), v = [[0, h, 0], [0, -h, 0]], f = [];
      for (var i = 0; i < 10; i++) v.push([Math.cos(i * Math.PI / 5), i % 2 ? -c : c, Math.sin(i * Math.PI / 5)]);
      for (var k = 0; k < 10; k++) f.push([k % 2 ? 1 : 0, 2 + k, 2 + (k + 1) % 10, 2 + (k + 2) % 10]);
      s = { v: v, f: f };
    } else if (sides === 12) {
      var ic = icosa(), dv = ic.f.map(function (t) { return mean(t.map(function (i) { return ic.v[i]; })); });
      s = { v: dv, f: ic.v.map(function (_, vi) { var out = []; ic.f.forEach(function (t, fi) { if (t.indexOf(vi) >= 0) out.push(fi); }); return out; }) };
    } else if (sides === 2) {
      var cv = [], front = [], back = [], rim = [], N = 24;
      for (var a = 0; a < N; a++) { var x = Math.cos(a / N * 2 * Math.PI), y = Math.sin(a / N * 2 * Math.PI); cv.push([x, y, 0.14], [x, y, -0.14]); front.push(a * 2); back.push(a * 2 + 1); }
      for (var b = 0; b < N; b++) rim.push([b * 2, b * 2 + 1, ((b + 1) % N) * 2 + 1, ((b + 1) % N) * 2]);
      s = { v: cv, f: [front, back].concat(rim), numbered: 2 };
    } else s = icosa();
    scaleToUnit(s);
    s.f = s.f.map(function (idx) { return order(s.v, idx); });
    s.faces = s.f.map(function (idx, i) {
      var pts = idx.map(function (j) { return s.v[j]; }), c = mean(pts), n = norm(c);
      var top = pts[0];
      if (s.f[i].length === 4 && (sides === 10 || sides === 100)) top = s.v[idx.filter(function (j) { return j < 2; })[0]];
      var up = norm(sub(top, c));
      if (sides === 6) up = norm(sub(mean([pts[0], pts[1]]), c));
      if (sides === 2) up = [0, 1, 0];
      return { idx: idx, c: c, n: n, up: up, right: cross(up, n), r: Math.sqrt(dot(sub(pts[0], c), sub(pts[0], c))) };
    });
    return s;
  }
  var cache = {};
  function solid(sides) { var k = [2, 4, 6, 8, 10, 12, 100].indexOf(sides) >= 0 ? sides : 20; return cache[k] || (cache[k] = build(k)); }

  /* Drehung, die Fläche f nach vorn bringt und ihre Zahl aufrecht stellt */
  function facing(f) {
    var z = [0, 0, 1], axis = cross(f.n, z), ang = Math.acos(Math.max(-1, Math.min(1, dot(f.n, z))));
    if (dot(axis, axis) < 1e-8) axis = [1, 0, 0];
    var q = qAxis(axis, ang), up = qRot(q, f.up);
    return qMul(qAxis(z, Math.atan2(up[0], up[1])), q);
  }

  var SKINS = {
    normal: { base: [40, 52, 98], edge: '#d9b36c', num: '#cfeeff', glow: 'rgba(143,216,242,.5)' },
    gold: { base: [122, 88, 22], edge: '#ffe6a3', num: '#fff3cf', glow: 'rgba(255,201,74,.95)' },
    red: { base: [106, 24, 32], edge: '#ff8f80', num: '#ffd2cc', glow: 'rgba(255,70,50,.9)' },
    drop: { base: [52, 56, 70], edge: '#7d8294', num: '#aeb3c2', glow: 'rgba(0,0,0,0)' }
  };

  /* die: {sides, v, drop}; liefert ein Objekt mit Wurfbahn */
  function make(d, i) {
    var s = solid(d.sides), count = s.numbered || s.faces.length;
    var target = d.sides === 2 ? (d.v === 1 ? 0 : 1) : Math.floor(Math.random() * count);
    var labels = [], pool = [], max = d.sides === 100 ? 100 : d.sides;
    for (var k = 1; k <= max; k++) if (k !== d.v) pool.push(k);
    pool.sort(function () { return Math.random() - 0.5; });
    for (var j = 0; j < count; j++) labels.push(j === target ? d.v : (pool.length ? pool.pop() : 1 + Math.floor(Math.random() * max)));
    return {
      d: d, s: s, target: target, labels: labels, q: facing(s.faces[target]), delay: i * 0.09, dur: 1.25,
      axis: norm([Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5]), spin: (3.5 + Math.random() * 1.5) * Math.PI,
      side: i % 2 ? 1 : -1, tilt: qMul(qAxis([1, 0, 0], -0.16), qAxis([0, 1, 0], (i % 2 ? -1 : 1) * 0.2))
    };
  }

  function bounce(p) {
    /* Höhe 1 -> 0 mit zwei Aufsetzern */
    if (p < 0.5) return 1 - Math.pow(p / 0.5, 2);
    if (p < 0.78) return 0.3 * (1 - Math.pow((p - 0.64) / 0.14, 2));
    if (p < 0.94) return 0.08 * (1 - Math.pow((p - 0.86) / 0.08, 2));
    return 0;
  }

  function draw(ctx, die, t, cx, cy, R) {
    var p = Math.max(0, Math.min(1, (t - die.delay) / die.dur));
    if (t < die.delay) return false;
    var ease = 1 - Math.pow(1 - p, 3), done = p >= 1;
    var h = bounce(p), x = cx + die.side * (1 - ease) * R * 3.2, y = cy - h * R * 3.4;
    var q = qMul(die.tilt, qMul(qAxis(die.axis, die.spin * (1 - ease)), die.q));
    var special = die.d.drop ? 'drop' : done && die.d.sides === 20 && die.d.v === 20 ? 'gold' : done && die.d.sides === 20 && die.d.v === 1 ? 'red' : 'normal';
    var skin = SKINS[special];
    var since = t - die.delay - die.dur, pop = since > 0 && since < 0.3 ? 1 + 0.14 * Math.sin(since / 0.3 * Math.PI) : 1;
    var size = R * pop * (die.d.drop && done ? 0.84 : 1);

    /* Schatten */
    ctx.save(); ctx.globalAlpha = 0.45 * (1 - h * 0.7); ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.ellipse(x, cy + R * 1.08, R * (0.85 - h * 0.35), R * 0.2 * (1 - h * 0.4), 0, 0, 7); ctx.fill(); ctx.restore();

    var verts = die.s.v.map(function (v) { var r = qRot(q, v), k = 5 / (5 - r[2]); return [x + r[0] * size * k, y - r[1] * size * k, r[2]]; });
    var list = die.s.faces.map(function (f, i) { return { f: f, i: i, n: qRot(q, f.n), z: qRot(q, f.c)[2] }; }).filter(function (o) { return o.n[2] > -0.05; });
    list.sort(function (a, b) { return a.z - b.z; });
    var light = norm([-0.45, 0.65, 0.62]), halfv = norm(add(light, [0, 0, 1]));
    if (done && special !== 'normal' && special !== 'drop') { ctx.save(); ctx.shadowColor = skin.glow; ctx.shadowBlur = 34 + 12 * Math.sin(t * 9); ctx.fillStyle = 'rgba(' + skin.base + ',1)'; ctx.beginPath(); ctx.arc(x, y, size * 0.78, 0, 7); ctx.fill(); ctx.restore(); }
    list.forEach(function (o) {
      var lam = Math.max(0, dot(o.n, light)), spec = Math.pow(Math.max(0, dot(o.n, halfv)), 22), k = 0.42 + lam * 0.95;
      var col = skin.base.map(function (c) { return Math.min(255, Math.round(c * k + spec * 120)); });
      var hi = col.map(function (c) { return Math.min(255, c + 34); });
      ctx.beginPath();
      o.f.idx.forEach(function (j, n) { var pt = verts[j]; if (n) ctx.lineTo(pt[0], pt[1]); else ctx.moveTo(pt[0], pt[1]); });
      ctx.closePath();
      var a = verts[o.f.idx[0]], b = verts[o.f.idx[Math.floor(o.f.idx.length / 2)]];
      var g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
      g.addColorStop(0, 'rgb(' + hi + ')'); g.addColorStop(1, 'rgb(' + col + ')');
      ctx.fillStyle = g; ctx.fill();
      var rim = die.d.sides === 2 && o.i > 1;
      ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1, size * (rim ? 0.015 : 0.035)); ctx.strokeStyle = skin.edge; ctx.globalAlpha = 0.55 + lam * 0.45; ctx.stroke(); ctx.globalAlpha = 1;
      if (rim || o.n[2] < 0.12) return;
      /* Zahl auf der Fläche */
      var f = o.f, sides = die.d.sides;
      var len = f.r * (sides === 20 ? 0.62 : sides === 4 ? 0.55 : sides === 8 ? 0.66 : sides === 10 || sides === 100 ? 0.4 : sides === 12 ? 0.72 : sides === 2 ? 0.7 : 0.72);
      var centre = sides === 10 || sides === 100 ? add(f.c, mul(f.up, -f.r * 0.08)) : f.c;
      function proj(v) { var r = qRot(q, v), kk = 5 / (5 - r[2]); return [x + r[0] * size * kk, y - r[1] * size * kk]; }
      var O = proj(centre), U = proj(add(centre, mul(f.up, len))), X = proj(add(centre, mul(f.right, len)));
      var label = String(die.labels[o.i]);
      ctx.save();
      ctx.transform((X[0] - O[0]) / 100, (X[1] - O[1]) / 100, (O[0] - U[0]) / 100, (O[1] - U[1]) / 100, O[0], O[1]);
      var front = done && o.i === die.target;
      ctx.font = '700 ' + (label.length > 2 ? 90 : 118) + 'px "Fira Sans Condensed", "Avenir Next Condensed", system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = skin.num; ctx.globalAlpha = front ? 1 : done ? 0.42 : 0.85;
      if (front) { ctx.shadowColor = skin.glow; ctx.shadowBlur = 16; }
      ctx.fillText(label, 0, 6);
      if (die.d.sides > 8 && (label === '6' || label === '9')) ctx.fillRect(-28, 60, 56, 10);
      ctx.restore();
    });
    return true;
  }

  /* Zeichnet alle Würfel; gibt {stop, landedAfter, canvas} zurück */
  function run(canvas, dice, onLand) {
    var ctx = canvas.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1);
    var W = canvas.clientWidth, H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    var n = dice.length, cols = n <= 4 ? n : Math.ceil(n / 2);
    if (W < 520) cols = Math.min(cols, 3);
    var rows = Math.ceil(n / cols), R = Math.min(n === 1 ? 112 : n <= 3 ? 86 : 62, W / (cols * 2.6), H / (rows * 3.6));
    var list = dice.map(make), sparks = [], landed = [], start = null, raf = 0, stopped = false;
    function pos(i) {
      var row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols), col = i - row * cols;
      return [W / 2 + (col - (inRow - 1) / 2) * R * 2.45, H / 2 + (row - (rows - 1) / 2) * R * 2.5];
    }
    function frame(ts) {
      if (stopped) return;
      if (start === null) start = ts;
      var t = (ts - start) / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      list.forEach(function (die, i) {
        var c = pos(i);
        draw(ctx, die, t, c[0], c[1], R);
        if (!landed[i] && t >= die.delay + die.dur * 0.5) {
          landed[i] = true;
          for (var k = 0; k < 14; k++) sparks.push({ x: c[0], y: c[1] + R, vx: (Math.random() - 0.5) * R * 7, vy: -Math.random() * R * 3, t: t });
          if (onLand) onLand(i);
        }
      });
      sparks.forEach(function (s) {
        var a = t - s.t; if (a > 0.55) return;
        ctx.globalAlpha = 1 - a / 0.55; ctx.fillStyle = '#ffdc8a';
        ctx.fillRect(s.x + s.vx * a, s.y + s.vy * a + R * 9 * a * a, 3, 3);
      });
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return { stop: function () { stopped = true; cancelAnimationFrame(raf); }, landedAfter: ((n - 1) * 0.09 + 1.25) * 1000 };
  }

  window.WizDice3d = { run: run, solid: solid };
})();
