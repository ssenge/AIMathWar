/* Line-art drawings for the posters. Each returns SVG markup drawn in currentColor.
   All figures are computed from the mathematics they show (zeta values, primes, lattices …). */
(function (global) {
  'use strict';
  var PI = Math.PI;
  function rng(seed) { var s = 0; for (var i = 0; i < seed.length; i++) s = (s * 31 + seed.charCodeAt(i)) >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function f(n) { return Math.round(n * 10) / 10; }
  function poly(pts, extra) { return '<polyline fill="none" points="' + pts.map(function (p) { return f(p[0]) + ',' + f(p[1]); }).join(' ') + '"' + (extra || '') + '/>'; }
  function isPrime(n) { if (n < 2) return false; for (var d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; }
  function theta(t) { return t / 2 * Math.log(t / (2 * PI)) - t / 2 - PI / 8 + 1 / (48 * t); }
  function Z(t) {
    var a = Math.sqrt(t / (2 * PI)), n = Math.floor(a), s = 0, th = theta(t), p = a - n;
    for (var k = 1; k <= n; k++) s += Math.cos(th - t * Math.log(k)) / Math.sqrt(k);
    var den = Math.cos(2 * PI * p); if (Math.abs(den) < 1e-4) { p += 2e-4; den = Math.cos(2 * PI * p); }
    return 2 * s + (n % 2 ? 1 : -1) * Math.pow(a, -0.5) * Math.cos(2 * PI * (p * p - p - 1 / 16)) / den;
  }
  var T = '<text font-family="ui-monospace,Menlo,monospace" font-size="8.5" fill="currentColor"';

  var V = {
    /* Hardy Z(t) as a spindle: lenses between consecutive zeros, engraved with horizontal lines */
    zeta: function (w, h) {
      var cx = w * 0.42, t0 = 12, t1 = 34, k = w * 0.085, out = [], R = [], L = [];
      var Y = function (t) { return 8 + (t - t0) / (t1 - t0) * (h - 16); };
      for (var y = 8; y <= h - 8; y += 2.6) { var t = t0 + (y - 8) / (h - 16) * (t1 - t0), x = Math.abs(Z(t)) * k; if (x > 1) out.push('<line x1="' + f(cx - x) + '" x2="' + f(cx + x) + '" y1="' + f(y) + '" y2="' + f(y) + '" stroke-width=".6"/>'); }
      for (var tt = t0; tt <= t1; tt += 0.05) { var z = Z(tt) * k; R.push([cx + z, Y(tt)]); L.push([cx - z, Y(tt)]); }
      out.push(poly(R, ' stroke-width="1.3"'), poly(L, ' stroke-width="1.3"'), '<line x1="' + cx + '" x2="' + cx + '" y1="4" y2="' + (h - 4) + '" stroke-width=".7"/>');
      [14.135, 21.022, 25.011, 30.425, 32.935].forEach(function (z) { var y = Y(z); out.push('<line x1="' + f(cx) + '" x2="' + f(w * 0.8) + '" y1="' + f(y) + '" y2="' + f(y) + '" stroke-width=".5" stroke-dasharray="2 2"/>' + T + ' x="' + f(w * 0.82) + '" y="' + f(y + 3) + '" stroke="none">' + z.toFixed(3) + '</text>'); });
      return out.join('');
    },
    /* ABC: curves from the prime factors of a and b to c */
    fan: function (w, h, r) {
      var out = [], left = [], primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37];
      primes.forEach(function (p, i) { left.push([w * 0.12, 10 + i * (h - 20) / (primes.length - 1), p]); });
      var tg = [[w * 0.86, h * 0.34], [w * 0.86, h * 0.62]];
      left.forEach(function (a) { tg.forEach(function (b, j) { for (var m = 0; m < 4; m++) { var cxp = w * (0.42 + m * 0.08), cyp = a[1] + (b[1] - a[1]) * (0.2 + 0.15 * m) + (j ? 6 : -6); out.push('<path fill="none" stroke-width=".55" d="M' + f(a[0]) + ',' + f(a[1]) + ' Q' + f(cxp) + ',' + f(cyp) + ' ' + f(b[0]) + ',' + f(b[1]) + '"/>'); } }); });
      left.forEach(function (a) { out.push('<circle cx="' + f(a[0]) + '" cy="' + f(a[1]) + '" r="2.2" fill="currentColor"/>' + T + ' x="' + f(a[0] - 6) + '" y="' + f(a[1] + 3) + '" text-anchor="end" stroke="none">' + a[2] + '</text>'); });
      tg.forEach(function (b) { out.push('<circle cx="' + f(b[0]) + '" cy="' + f(b[1]) + '" r="3.2" fill="currentColor"/>'); });
      return out.join('');
    },
    /* e^{iθ}: a rosette of circles centred on the unit circle */
    rosette: function (w, h) {
      var cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.24, out = [];
      for (var i = 0; i < 36; i++) { var a = i / 36 * 2 * PI; out.push('<circle fill="none" stroke-width=".6" cx="' + f(cx + R * Math.cos(a)) + '" cy="' + f(cy + R * Math.sin(a)) + '" r="' + f(R) + '"/>'); }
      out.push('<line x1="' + f(cx - 2.2 * R) + '" x2="' + f(cx + 2.2 * R) + '" y1="' + cy + '" y2="' + cy + '" stroke-width=".7"/>');
      out.push('<circle cx="' + f(cx - R) + '" cy="' + cy + '" r="3" fill="currentColor"/><circle cx="' + f(cx + R) + '" cy="' + cy + '" r="3" fill="currentColor"/>');
      return out.join('');
    },
    /* odd zeta values: 2^s(ζ(s+it) − 1) for s = 3, 5, 7 */
    loops: function (w, h) {
      var out = [], ss = [3, 5, 7], band = h / 3;
      ss.forEach(function (s, b) {
        var pts = [], cy = band * (b + 0.5), cx = w * 0.57, sx = w * 0.3, sy = band * 0.36;
        for (var t = 0; t <= 80; t += 0.04) { var re = 0, im = 0; for (var n = 2; n <= 30; n++) { var m = Math.pow(2 / n, s); re += m * Math.cos(t * Math.log(n)); im -= m * Math.sin(t * Math.log(n)); } pts.push([cx + re * sx, cy + im * sy]); }
        out.push(poly(pts, ' stroke-width=".45"'), T + ' x="4" y="' + f(cy + 3) + '" stroke="none">s = ' + s + '</text>');
      });
      return out.join('');
    },
    /* quadratic residues: cell (i, j) black when i·j is a square mod p */
    grid: function (w, h, r) {
      var p = 31, cols = 16, rows = Math.round(cols * h / w), cs = Math.min((w - 8) / cols, (h - 8) / rows), out = [], ox = (w - cols * cs) / 2, oy = (h - rows * cs) / 2, sh = Math.floor(r() * 9);
      for (var i = 0; i < cols; i++) for (var j = 0; j < rows; j++) {
        var v = ((i + 1) * (j + 1 + sh)) % p, sq = false; for (var x = 1; x < p; x++) if ((x * x) % p === v) { sq = true; break; }
        out.push('<rect x="' + f(ox + i * cs) + '" y="' + f(oy + j * cs) + '" width="' + f(cs) + '" height="' + f(cs) + '" stroke-width=".5" fill="' + (sq ? 'currentColor' : 'none') + '"/>');
      }
      return out.join('');
    },
    /* p-adic balls: each disc splits into p smaller discs (p = 3) */
    padic: function (w, h) {
      var out = [];
      (function rec(x, y, rad, d) {
        out.push('<circle fill="none" stroke-width="' + (1.2 - d * 0.25) + '" cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(rad) + '"/>');
        if (d === 3) { out.push('<circle cx="' + f(x) + '" cy="' + f(y) + '" r="1.4" fill="currentColor"/>'); return; }
        for (var i = 0; i < 3; i++) { var a = -PI / 2 + i * 2 * PI / 3; rec(x + rad * 0.5 * Math.cos(a), y + rad * 0.5 * Math.sin(a), rad * 0.44, d + 1); }
      })(w / 2, h / 2 + 4, Math.min(w, h) * 0.46, 0);
      return out.join('');
    },
    /* unit lattice with a hatched fundamental domain */
    lattice: function (w, h) {
      var out = [], s = 13, a = [s * 2, s * 0.6], b = [s * 0.7, s * 1.8], cx = w / 2 - s, cy = h / 2 - s;
      for (var i = -12; i <= 12; i++) for (var j = -12; j <= 12; j++) { var x = cx + i * a[0] / 2 + j * b[0] / 2, y = cy + i * a[1] / 2 + j * b[1] / 2; if (x > 3 && x < w - 3 && y > 3 && y < h - 3) out.push('<circle cx="' + f(x) + '" cy="' + f(y) + '" r="1.3" fill="currentColor"/>'); }
      var P = [[cx, cy], [cx + a[0] * 2, cy + a[1] * 2], [cx + a[0] * 2 + b[0] * 2, cy + a[1] * 2 + b[1] * 2], [cx + b[0] * 2, cy + b[1] * 2]];
      out.push('<polygon fill="none" stroke-width="1.3" points="' + P.map(function (p) { return f(p[0]) + ',' + f(p[1]); }).join(' ') + '"/>');
      for (var k = 1; k < 12; k++) { var u = k / 12; out.push('<line stroke-width=".5" x1="' + f(P[0][0] + (P[3][0] - P[0][0]) * u) + '" y1="' + f(P[0][1] + (P[3][1] - P[0][1]) * u) + '" x2="' + f(P[1][0] + (P[2][0] - P[1][0]) * u) + '" y2="' + f(P[1][1] + (P[2][1] - P[1][1]) * u) + '"/>'); }
      return out.join('');
    },
    /* the plane x1 + x2 + x3 = 0 seen as a triangular lattice inside a hexagon */
    hex: function (w, h) {
      var out = [], cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.44, s = R / 5, hx = [];
      for (var i = 0; i < 6; i++) { var a = PI / 6 + i * PI / 3; hx.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); }
      out.push('<polygon fill="none" stroke-width="1.4" points="' + hx.map(function (p) { return f(p[0]) + ',' + f(p[1]); }).join(' ') + '"/>');
      for (var q = -5; q <= 5; q++) for (var r2 = -5; r2 <= 5; r2++) { var t3 = -q - r2; if (Math.abs(t3) > 5) continue; var x = cx + s * (q + r2 / 2) , y = cy + s * r2 * 0.866; out.push('<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + (q === 0 && r2 === 0 ? 3 : 1.4) + '" fill="currentColor"/>'); }
      for (var k = 0; k < 3; k++) { var a2 = k * PI / 3; out.push('<line stroke-width=".6" stroke-dasharray="3 3" x1="' + f(cx - R * Math.cos(a2)) + '" y1="' + f(cy - R * Math.sin(a2)) + '" x2="' + f(cx + R * Math.cos(a2)) + '" y2="' + f(cy + R * Math.sin(a2)) + '"/>'); }
      return out.join('');
    },
    /* Ulam spiral: primes as dots */
    ulam: function (w, h) {
      var out = [], s = 5.2, x = 0, y = 0, dx = 1, dy = 0, seg = 1, n = 1, cx = w / 2, cy = h / 2;
      while (Math.abs(x) * s < w / 2 - 3 || Math.abs(y) * s < h / 2 - 3) {
        for (var rep = 0; rep < 2; rep++) { for (var i = 0; i < seg; i++) { if (isPrime(n) && Math.abs(x * s) < w / 2 - 3 && Math.abs(y * s) < h / 2 - 3) out.push('<circle cx="' + f(cx + x * s) + '" cy="' + f(cy + y * s) + '" r="1.5" fill="currentColor"/>'); x += dx; y += dy; n++; } var t = dx; dx = -dy; dy = t; }
        seg++; if (n > 6000) break;
      }
      return out.join('');
    },
    /* Ramsey-style graph: K_n with two edge colours, solid and dashed */
    graph: function (w, h, r) {
      var out = [], n = 9, cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.42, P = [];
      for (var i = 0; i < n; i++) { var a = -PI / 2 + i * 2 * PI / n; P.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); }
      for (var i2 = 0; i2 < n; i2++) for (var j = i2 + 1; j < n; j++) { var solid = r() < 0.5; out.push('<line x1="' + f(P[i2][0]) + '" y1="' + f(P[i2][1]) + '" x2="' + f(P[j][0]) + '" y2="' + f(P[j][1]) + '" stroke-width="' + (solid ? 1.1 : .6) + '"' + (solid ? '' : ' stroke-dasharray="2.5 2.5"') + '/>'); }
      P.forEach(function (p) { out.push('<circle cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="3.4" fill="currentColor"/>'); });
      return out.join('');
    },
    /* kissing circles: one sphere touched by its neighbours */
    kissing: function (w, h) {
      var out = [], cx = w / 2, cy = h / 2, r = Math.min(w, h) * 0.15;
      out.push('<circle fill="currentColor" fill-opacity=".9" cx="' + cx + '" cy="' + cy + '" r="' + f(r) + '"/>');
      for (var i = 0; i < 6; i++) { var a = i * PI / 3; out.push('<circle fill="none" stroke-width="1.2" cx="' + f(cx + 2 * r * Math.cos(a)) + '" cy="' + f(cy + 2 * r * Math.sin(a)) + '" r="' + f(r) + '"/>'); }
      for (var k = 0; k < 12; k++) { var b = k * PI / 6 + PI / 12, d = 3.35 * r; out.push('<circle fill="none" stroke-width=".5" stroke-dasharray="2 2" cx="' + f(cx + d * Math.cos(b)) + '" cy="' + f(cy + d * Math.sin(b)) + '" r="' + f(r * 0.62) + '"/>'); }
      return out.join('');
    },
    /* a random walk */
    walk: function (w, h, r) {
      var pts = [[w / 2, h / 2]], x = w / 2, y = h / 2;
      for (var i = 0; i < 2600; i++) { var a = Math.floor(r() * 4) * PI / 2; x = Math.min(w - 4, Math.max(4, x + 3 * Math.cos(a))); y = Math.min(h - 4, Math.max(4, y + 3 * Math.sin(a))); pts.push([x, y]); }
      return poly(pts, ' stroke-width=".55"') + '<circle cx="' + f(w / 2) + '" cy="' + f(h / 2) + '" r="3" fill="currentColor"/>';
    },
    lissajous: function (w, h, r) {
      var a = 3 + Math.floor(r() * 3), b = a + 1 + Math.floor(r() * 2), pts = [];
      for (var t = 0; t <= 2 * PI + 0.01; t += 0.005) pts.push([w / 2 + w * 0.44 * Math.sin(a * t + PI / 2), h / 2 + h * 0.44 * Math.sin(b * t)]);
      return poly(pts, ' stroke-width=".8"');
    },
    /* torus knot (p, q) */
    knot: function (w, h, r) {
      var p = 2 + Math.floor(r() * 2), q = p === 2 ? 5 : 7, pts = [], sc = Math.min(w, h) * 0.15;
      for (var t = 0; t <= 2 * PI + 0.01; t += 0.004) { var rr = Math.cos(q * t) + 2; pts.push([w / 2 + sc * rr * Math.cos(p * t), h / 2 + sc * rr * Math.sin(p * t)]); }
      return poly(pts, ' stroke-width="2.6" stroke-opacity=".25"') + poly(pts, ' stroke-width=".9"');
    },
    /* matrix multiplication tensor: n×n blocks, some products used */
    matrix: function (w, h, r) {
      var out = [], n = 4, cs = Math.min(w, h) / (n * n + n + 1), ox = (w - (n * n + n - 1) * cs) / 2, oy = (h - (n * n + n - 1) * cs) / 2;
      for (var I = 0; I < n; I++) for (var J = 0; J < n; J++) for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) {
        var x = ox + (I * (n + 1) + i) * cs, y = oy + (J * (n + 1) + j) * cs, on = r() < 0.3;
        out.push('<rect x="' + f(x) + '" y="' + f(y) + '" width="' + f(cs * 0.86) + '" height="' + f(cs * 0.86) + '" stroke-width=".5" fill="' + (on ? 'currentColor' : 'none') + '"/>');
      }
      return out.join('');
    },
    /* Collatz orbits: turn one way on even steps, the other on odd steps */
    collatz: function (w, h) {
      var out = [], len = 4.2, ae = 0.16, ao = -0.31;
      for (var s = 2; s < 160; s += 3) {
        var seq = [], n = s; while (n !== 1 && seq.length < 200) { seq.push(n); n = n % 2 ? 3 * n + 1 : n / 2; } seq.push(1); seq.reverse();
        var x = w / 2, y = h - 4, a = -PI / 2, pts = [[x, y]];
        seq.forEach(function (v) { a += v % 2 ? ao : ae; x += len * Math.cos(a); y += len * Math.sin(a); pts.push([x, y]); });
        out.push(poly(pts.filter(function (p) { return p[0] > 0 && p[0] < w && p[1] > 0 && p[1] < h; }), ' stroke-width=".45" stroke-opacity=".9"'));
      }
      return out.join('');
    },

    /* zeta(1/2+it) = Z(t)·e^{-iθ(t)} traced in the complex plane: every pass through 0 is a zero */
    zetapath: function (w, h) {
      var pts = [], cx = w * 0.42, cy = h / 2, sc = Math.min(w, h) * 0.13;
      for (var t = 3; t <= 42; t += 0.02) { var z = Z(t), th = theta(t); pts.push([cx + sc * z * Math.cos(-th), cy + sc * z * Math.sin(-th)]); }
      return '<line x1="4" x2="' + (w - 4) + '" y1="' + cy + '" y2="' + cy + '" stroke-width=".5"/><line x1="' + cx + '" x2="' + cx + '" y1="4" y2="' + (h - 4) + '" stroke-width=".5"/>' +
        poly(pts, ' stroke-width=".7"') + '<circle cx="' + cx + '" cy="' + cy + '" r="3.2" fill="currentColor"/>' + T + ' x="' + (cx + 6) + '" y="' + (cy - 6) + '" stroke="none">0</text>';
    },
    /* Beal: x^i + y^j = z^k drawn as isometric stacks of unit cubes (2³ + 2³ = 2⁴) */
    cubes: function (w, h) {
      var out = [], u = Math.min(w, h) * 0.055, ox = w / 2, oy = h * 0.2;
      function cube(x, y, z, bx) { var px = bx + (x - y) * u * 0.87, py = oy + (x + y) * u * 0.5 - z * u;
        var top = [[px, py], [px + u * .87, py + u * .5], [px, py + u], [px - u * .87, py + u * .5]];
        out.push('<polygon fill="none" stroke-width=".7" points="' + top.map(function (p) { return f(p[0]) + ',' + f(p[1]); }).join(' ') + '"/>');
        out.push('<path fill="none" stroke-width=".7" d="M' + f(px - u * .87) + ',' + f(py + u * .5) + 'v' + f(u) + 'l' + f(u * .87) + ',' + f(u * .5) + 'l' + f(u * .87) + ',' + f(-u * .5) + 'v' + f(-u) + 'M' + f(px) + ',' + f(py + u) + 'v' + f(u) + '"/>'); }
      function block(n, m, k, bx, by) { for (var z = 0; z < k; z++) for (var x = n - 1; x >= 0; x--) for (var y = m - 1; y >= 0; y--) { var save = oy; oy = by; cube(x, y, z, bx); oy = save; } }
      block(2, 2, 2, w * 0.2, h * 0.18); block(2, 2, 2, w * 0.5, h * 0.18); block(4, 2, 2, w * 0.68, h * 0.55);
      out.push(T + ' x="' + f(w * 0.35) + '" y="' + f(h * 0.42) + '" stroke="none" font-size="14">+</text>' + T + ' x="' + f(w * 0.3) + '" y="' + f(h * 0.82) + '" stroke="none" font-size="14">=</text>');
      return out.join('');
    },
    /* a torus (abelian varieties are tori) */
    torus: function (w, h) {
      var out = [], cx = w / 2, cy = h / 2, R = Math.min(w, h * 1.6) * 0.3, r = R * 0.42;
      for (var i = 0; i < 18; i++) { var v = i / 18 * 2 * PI, pts = []; for (var u = 0; u <= 2 * PI + .01; u += .05) { var x = (R + r * Math.cos(v)) * Math.cos(u), y = (R + r * Math.cos(v)) * Math.sin(u) * 0.42 + r * Math.sin(v) * 0.9; pts.push([cx + x, cy + y]); } out.push(poly(pts, ' stroke-width=".45"')); }
      for (var j = 0; j < 30; j++) { var u2 = j / 30 * 2 * PI, pts2 = []; for (var v2 = 0; v2 <= 2 * PI + .01; v2 += .06) { var x2 = (R + r * Math.cos(v2)) * Math.cos(u2), y2 = (R + r * Math.cos(v2)) * Math.sin(u2) * 0.42 + r * Math.sin(v2) * 0.9; pts2.push([cx + x2, cy + y2]); } out.push(poly(pts2, ' stroke-width=".45"')); }
      return out.join('');
    },
    /* the elliptic curve y² = x³ − x + 1 with its integer points */
    curve: function (w, h) {
      var out = [], cx = w * 0.42, cy = h / 2, s = Math.min(w, h) * 0.13, up = [], dn = [];
      for (var x = -1.33; x <= 3.2; x += 0.005) { var v = x * x * x - x + 1; if (v < 0) continue; var y = Math.sqrt(v); if (cx + x * s > w - 2 || y * s > h / 2 - 2) continue; up.push([cx + x * s, cy - y * s]); dn.push([cx + x * s, cy + y * s]); }
      for (var gx = -3; gx <= 5; gx++) for (var gy = -3; gy <= 3; gy++) { var X = cx + gx * s, Y = cy + gy * s; if (X > 2 && X < w - 2 && Y > 2 && Y < h - 2) out.push('<circle cx="' + f(X) + '" cy="' + f(Y) + '" r=".9" fill="currentColor" fill-opacity=".5"/>'); }
      out.push(poly(up.reverse().concat(dn), ' stroke-width="1.4"'));
      [[-1, 1], [-1, -1], [0, 1], [0, -1], [1, 1], [1, -1], [3, 5]].forEach(function (p) { var X = cx + p[0] * s, Y = cy - p[1] * s; if (Y > 2 && Y < h - 2) out.push('<circle cx="' + f(X) + '" cy="' + f(Y) + '" r="3" fill="currentColor"/>'); });
      return out.join('');
    },
    /* the curve y² = x³ + 7 over F_67 (Bitcoin's equation, tiny field): all points, and P, 2P, 3P … joined */
    ecfp: function (w, h) {
      var p = 67, out = [], pts = [], m = 6, cs = Math.min((w - 2 * m) / p, (h - 2 * m) / p), ox = (w - p * cs) / 2, oy = (h - p * cs) / 2;
      var md = function (a) { return ((a % p) + p) % p; }, inv = function (a) { var r = 1, b = md(a), e = p - 2; while (e) { if (e & 1) r = r * b % p; b = b * b % p; e >>= 1; } return r; };
      var X = function (x) { return ox + (x + 0.5) * cs; }, Y = function (y) { return oy + (p - y - 0.5) * cs; };
      for (var x = 0; x < p; x++) for (var y = 0; y < p; y++) if (md(y * y - x * x * x - 7) === 0) { pts.push([x, y]); out.push('<circle cx="' + f(X(x)) + '" cy="' + f(Y(y)) + '" r="1.3" fill="currentColor" fill-opacity=".45"/>'); }
      var P = [2, 22], Q = P.slice(), chain = [P];
      if (md(P[1] * P[1] - P[0] * P[0] * P[0] - 7) !== 0) P = pts[3], Q = P.slice(), chain = [P];
      for (var k = 2; k <= 7; k++) {
        var l = (Q[0] === P[0] && Q[1] === P[1]) ? md(3 * Q[0] * Q[0] * inv(2 * Q[1])) : md((Q[1] - P[1]) * inv(Q[0] - P[0]));
        var x3 = md(l * l - Q[0] - P[0]); Q = [x3, md(l * (P[0] - x3) - P[1])]; chain.push(Q);
      }
      out.push(poly(chain.map(function (c) { return [X(c[0]), Y(c[1])]; }), ' stroke-width=".8" stroke-dasharray="2 2"'));
      chain.forEach(function (c, i) { out.push('<circle cx="' + f(X(c[0])) + '" cy="' + f(Y(c[1])) + '" r="' + (i ? 2.6 : 3.6) + '" fill="currentColor"/>'); });
      return out.join('');
    },
    /* powers g^k of g = x + 1 in GF(2^8) (AES polynomial), one row of bits per power */
    gf2: function (w, h) {
      var out = [], rows = 24, cols = 8, cs = Math.min((w - 8) / (cols * 3.6), (h - 8) / rows), gap = cs * 0.22, bw = cols * cs, ox = (w - bw * 3 - gap * 8 * 2) / 2, oy = (h - rows * cs) / 2, v = 1;
      for (var k = 0; k < rows * 3; k++) {
        var col = Math.floor(k / rows), row = k % rows, x0 = ox + col * (bw + gap * 8);
        for (var b = 0; b < cols; b++) out.push('<rect x="' + f(x0 + b * cs) + '" y="' + f(oy + row * cs) + '" width="' + f(cs - .6) + '" height="' + f(cs - .6) + '" stroke-width=".4" fill="' + ((v >> (7 - b)) & 1 ? 'currentColor' : 'none') + '"/>');
        var t = v << 1; if (t & 256) t ^= 0x11b; v = t ^ v;
      }
      return out.join('');
    },
    /* a sphere whose latitude lines are twisted: same shape, different smoothness */
    sphere4: function (w, h) {
      var out = [], cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.44;
      out.push('<circle fill="none" stroke-width="1.3" cx="' + cx + '" cy="' + cy + '" r="' + f(R) + '"/>');
      for (var i = 1; i < 12; i++) { var lat = -PI / 2 + i * PI / 12, ry = R * Math.cos(lat), pts = []; for (var a = 0; a <= 2 * PI + .01; a += .04) { var tw = Math.sin(a * 3 + i) * R * 0.05 * Math.sin(i / 12 * PI); pts.push([cx + ry * Math.cos(a), cy + R * Math.sin(lat) + ry * 0.28 * Math.sin(a) + tw]); } out.push(poly(pts, ' stroke-width=".5"')); }
      for (var k = 0; k < 8; k++) { var b = k * PI / 8, pts2 = []; for (var t = -PI / 2; t <= PI / 2 + .01; t += .04) pts2.push([cx + R * Math.cos(t) * Math.cos(b), cy + R * Math.sin(t)]); out.push(poly(pts2, ' stroke-width=".5" stroke-dasharray="1.5 2"')); }
      return out.join('');
    },
    /* a polytope and a walk along its edges */
    polytope: function (w, h, r) {
      var out = [], n = 11, cx = w / 2, cy = h / 2, P = [];
      for (var i = 0; i < n; i++) { var a = i / n * 2 * PI + r() * 0.3, rr = Math.min(w, h) * (0.36 + r() * 0.1); P.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a) * 0.9]); }
      var Q = P.map(function (p) { return [cx + (p[0] - cx) * 0.45 + 8, cy + (p[1] - cy) * 0.45 - 6]; });
      for (var j = 0; j < n; j++) { var k = (j + 1) % n; out.push('<line stroke-width="1.1" x1="' + f(P[j][0]) + '" y1="' + f(P[j][1]) + '" x2="' + f(P[k][0]) + '" y2="' + f(P[k][1]) + '"/>', '<line stroke-width=".6" x1="' + f(Q[j][0]) + '" y1="' + f(Q[j][1]) + '" x2="' + f(Q[k][0]) + '" y2="' + f(Q[k][1]) + '"/>', '<line stroke-width=".4" stroke-dasharray="2 2" x1="' + f(P[j][0]) + '" y1="' + f(P[j][1]) + '" x2="' + f(Q[j][0]) + '" y2="' + f(Q[j][1]) + '"/>'); }
      var path = [P[0], P[1], Q[1], Q[2], Q[3], P[3], P[4], P[5], Q[5], Q[6], P[6], P[7]];
      out.push(poly(path, ' stroke-width="2.6"'), '<circle cx="' + f(P[0][0]) + '" cy="' + f(P[0][1]) + '" r="3.5" fill="currentColor"/><circle cx="' + f(P[7][0]) + '" cy="' + f(P[7][1]) + '" r="3.5" fill="currentColor"/>');
      return out.join('');
    },
    /* an arithmetic circuit: inputs at the bottom, + and × gates above */
    circuit: function (w, h, r) {
      var out = [], layers = [7, 6, 5, 3, 2, 1], L = [], dy = (h - 24) / (layers.length - 1);
      layers.forEach(function (n, i) { var row = []; for (var j = 0; j < n; j++) row.push([w / 2 + (j - (n - 1) / 2) * (w - 30) / 7, h - 12 - i * dy]); L.push(row); });
      for (var i2 = 1; i2 < L.length; i2++) L[i2].forEach(function (g) { var a = L[i2 - 1][Math.floor(r() * L[i2 - 1].length)], b = L[i2 - 1][Math.floor(r() * L[i2 - 1].length)]; [a, b].forEach(function (s) { out.push('<line stroke-width=".7" x1="' + f(s[0]) + '" y1="' + f(s[1]) + '" x2="' + f(g[0]) + '" y2="' + f(g[1]) + '"/>'); }); });
      L.forEach(function (row, i3) { row.forEach(function (g, j) { if (i3 === 0) out.push('<rect x="' + f(g[0] - 4) + '" y="' + f(g[1] - 4) + '" width="8" height="8" fill="currentColor"/>'); else out.push('<circle cx="' + f(g[0]) + '" cy="' + f(g[1]) + '" r="7.5" fill="var(--c, #fff)" stroke-width="1"/>' + T + ' x="' + f(g[0]) + '" y="' + f(g[1] + 3) + '" text-anchor="middle" stroke="none" font-size="9">' + ((i3 + j) % 2 ? '×' : '+') + '</text>'); }); });
      return out.join('');
    },
    /* a sunflower: petals that share exactly the same core */
    sunflower: function (w, h) {
      var out = [], cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.42, n = 7;
      for (var i = 0; i < n; i++) { var a = i / n * 2 * PI; out.push('<ellipse fill="none" stroke-width=".9" cx="' + f(cx + R * 0.52 * Math.cos(a)) + '" cy="' + f(cy + R * 0.52 * Math.sin(a)) + '" rx="' + f(R * 0.55) + '" ry="' + f(R * 0.2) + '" transform="rotate(' + f(a * 180 / PI) + ' ' + f(cx + R * 0.52 * Math.cos(a)) + ' ' + f(cy + R * 0.52 * Math.sin(a)) + ')"/>');
        for (var k = 0; k < 3; k++) out.push('<circle r="1.8" fill="currentColor" cx="' + f(cx + R * (0.5 + k * 0.17) * Math.cos(a)) + '" cy="' + f(cy + R * (0.5 + k * 0.17) * Math.sin(a)) + '"/>'); }
      out.push('<circle fill="currentColor" cx="' + cx + '" cy="' + cy + '" r="' + f(R * 0.16) + '"/>');
      return out.join('');
    },
    /* Kakeya: a unit needle in every direction, packed into a small set */
    kakeya: function (w, h) {
      var out = [], cx = w / 2, cy = h / 2, L = Math.min(w, h) * 0.46;
      for (var i = 0; i < 72; i++) { var a = i / 72 * PI, off = Math.sin(3 * a) * L * 0.32; var mx = cx + off * Math.cos(a + PI / 2), my = cy + off * Math.sin(a + PI / 2);
        out.push('<line stroke-width=".55" x1="' + f(mx - L * Math.cos(a)) + '" y1="' + f(my - L * Math.sin(a)) + '" x2="' + f(mx + L * Math.cos(a)) + '" y2="' + f(my + L * Math.sin(a)) + '"/>'); }
      return out.join('');
    },
    /* a lattice gauge field: links with arrows, one highlighted plaquette */
    field: function (w, h, r) {
      var out = [], s = 22, nx = Math.floor((w - 16) / s), ny = Math.floor((h - 16) / s), ox = (w - nx * s) / 2, oy = (h - ny * s) / 2;
      for (var i = 0; i <= nx; i++) for (var j = 0; j <= ny; j++) { var x = ox + i * s, y = oy + j * s;
        if (i < nx) { var d = r() < .5; out.push('<line stroke-width=".8" x1="' + f(x) + '" y1="' + f(y) + '" x2="' + f(x + s) + '" y2="' + f(y) + '"/><path fill="currentColor" stroke="none" d="M' + f(x + s / 2 + (d ? 3 : -3)) + ',' + f(y) + 'l' + (d ? -5 : 5) + ',-2.5v5z"/>'); }
        if (j < ny) { var e = r() < .5; out.push('<line stroke-width=".8" x1="' + f(x) + '" y1="' + f(y) + '" x2="' + f(x) + '" y2="' + f(y + s) + '"/><path fill="currentColor" stroke="none" d="M' + f(x) + ',' + f(y + s / 2 + (e ? 3 : -3)) + 'l-2.5,' + (e ? -5 : 5) + 'h5z"/>'); }
        out.push('<circle cx="' + f(x) + '" cy="' + f(y) + '" r="1.6" fill="currentColor"/>'); }
      var px = ox + Math.floor(nx / 2) * s, py = oy + Math.floor(ny / 2) * s;
      out.push('<rect x="' + f(px) + '" y="' + f(py) + '" width="' + s + '" height="' + s + '" fill="currentColor" fill-opacity=".85"/>');
      return out.join('');
    },
    /* the critical strip with a zero-free region shaded to the right of Re s = 7/8 */
    strip: function (w, h) {
      var out = [], x0 = w * 0.1, x1 = w * 0.9, X = function (s) { return x0 + s * (x1 - x0); };
      for (var y = 6; y < h - 4; y += 3.2) out.push('<line stroke-width=".5" x1="' + f(X(7 / 8)) + '" x2="' + f(X(1)) + '" y1="' + f(y) + '" y2="' + f(y) + '"/>');
      [0, 0.5, 7 / 8, 1].forEach(function (s, i) { out.push('<line x1="' + f(X(s)) + '" x2="' + f(X(s)) + '" y1="4" y2="' + (h - 14) + '" stroke-width="' + (i === 1 ? 1.4 : .8) + '"' + (i === 1 ? ' stroke-dasharray="3 3"' : '') + '/>' + T + ' x="' + f(X(s)) + '" y="' + (h - 2) + '" text-anchor="middle" stroke="none">' + ['0', '½', '⅞', '1'][i] + '</text>'); });
      [14.135, 21.022, 25.011, 30.425, 32.935, 37.586, 40.919, 43.327, 48.005].forEach(function (t) { out.push('<circle cx="' + f(X(0.5)) + '" cy="' + f(h - 16 - (t - 10) / 40 * (h - 26)) + '" r="2.6" fill="currentColor"/>'); });
      return out.join('');
    },
    /* Ford circles: one circle on every rational number p/q */
    ford: function (w, h) {
      var out = [], x0 = 6, x1 = w - 6, base = h - 8, S = x1 - x0;
      for (var q = 1; q <= 14; q++) for (var p = 0; p <= q; p++) { var g = function (a, b) { return b ? g(b, a % b) : a; }; if (g(p, q) !== 1) continue; var r = S / (2 * q * q); if (r < 0.6) continue; out.push('<circle fill="none" stroke-width="' + (q < 4 ? 1 : .55) + '" cx="' + f(x0 + S * p / q) + '" cy="' + f(base - Math.min(r, base - 4)) + '" r="' + f(Math.min(r, base - 4)) + '"/>'); }
      out.push('<line x1="' + x0 + '" x2="' + x1 + '" y1="' + base + '" y2="' + base + '" stroke-width="1.2"/>');
      return out.join('');
    },
    /* a pair of binary trees: how elements of Thompson's group F are drawn */
    tree: function (w, h, r) {
      var out = [];
      function grow(x, y, dx, d, up) { if (d === 0 || (d < 3 && r() < .35)) { out.push('<circle cx="' + f(x) + '" cy="' + f(y) + '" r="1.8" fill="currentColor"/>'); return; } var ny = y + (up ? -1 : 1) * h * 0.11; [x - dx, x + dx].forEach(function (nx) { out.push('<line stroke-width=".9" x1="' + f(x) + '" y1="' + f(y) + '" x2="' + f(nx) + '" y2="' + f(ny) + '"/>'); grow(nx, ny, dx / 2, d - 1, up); }); }
      grow(w / 2, h * 0.06, w * 0.22, 4, false); grow(w / 2, h * 0.94, w * 0.22, 4, true);
      out.push('<line stroke-width=".5" stroke-dasharray="2 3" x1="4" x2="' + (w - 4) + '" y1="' + h / 2 + '" y2="' + h / 2 + '"/>');
      return out.join('');
    },
    /* the Cayley graph of the free group on two generators */
    cayley: function (w, h) {
      var out = [];
      (function rec(x, y, len, from, d) { if (d === 0) return; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (v, i) { if (from === (i ^ 1)) return; var nx = x + v[0] * len, ny = y + v[1] * len; out.push('<line stroke-width="' + f(0.3 + d * 0.22) + '" x1="' + f(x) + '" y1="' + f(y) + '" x2="' + f(nx) + '" y2="' + f(ny) + '"/>'); rec(nx, ny, len / 2, i, d - 1); }); })(w / 2, h / 2, Math.min(w, h) * 0.25, -1, 6);
      return out.join('');
    },
    /* the plane coloured in hexagons: 7 colours always suffice */
    colour: function (w, h) {
      var out = [], s = 11, sh = ['currentColor', 'none', 'url(#hatch)'];
      out.push('<defs><pattern id="hatch" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0,3L3,0" stroke-width=".6"/></pattern></defs>');
      for (var q = -9; q <= 9; q++) for (var r2 = -9; r2 <= 9; r2++) { var x = w / 2 + s * 1.5 * q, y = h / 2 + s * 1.732 * (r2 + q / 2); if (x < -s || x > w + s || y < -s || y > h + s) continue;
        var c = ((q + 3 * r2) % 7 + 7) % 7, pts = []; for (var k = 0; k < 6; k++) { var a = k * PI / 3; pts.push([x + s * Math.cos(a), y + s * Math.sin(a)]); }
        var clipped = pts.map(function (p) { return [Math.max(1, Math.min(w - 1, p[0])), Math.max(1, Math.min(h - 1, p[1]))]; });
        out.push('<polygon stroke-width=".6" fill="' + (c === 0 ? 'currentColor' : c === 3 ? 'url(#hatch)' : 'none') + '" points="' + clipped.map(function (p) { return f(p[0]) + ',' + f(p[1]); }).join(' ') + '"/>'); }
      return out.join('');
    },
    /* limit cycles of a planar polynomial vector field */
    cycles: function (w, h) {
      var out = [], cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.46;
      [0.22, 0.44, 0.7, 0.95].forEach(function (k, i) { var pts = []; for (var a = 0; a <= 2 * PI + .01; a += .03) { var rr = R * k * (1 + 0.12 * Math.sin(3 * a + i)); pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a) * 0.82]); } out.push(poly(pts, ' stroke-width="1.6"')); });
      for (var s = 0; s < 14; s++) { var pts2 = [], a0 = s / 14 * 2 * PI, rr0 = R * (0.3 + (s % 3) * 0.2); for (var t = 0; t < 7; t += 0.05) { var rr = rr0 + Math.sin(t * 1.3) * R * 0.08; pts2.push([cx + rr * Math.cos(a0 + t), cy + rr * Math.sin(a0 + t) * 0.82]); } out.push(poly(pts2, ' stroke-width=".4" stroke-dasharray="1.5 2"')); }
      return out.join('');
    },
    /* streamlines of a vortex pair: where a flow could blow up */
    flow: function (w, h) {
      var out = [], v = [[w * 0.36, h / 2, 1], [w * 0.64, h / 2, -1]];
      function vel(x, y) { var u = 0.6, vv = 0; v.forEach(function (c) { var dx = x - c[0], dy = y - c[1], r2 = dx * dx + dy * dy + 30; u += -c[2] * dy / r2 * 120; vv += c[2] * dx / r2 * 120; }); return [u, vv]; }
      for (var k = 0; k < 22; k++) { var x = 2, y = 4 + k * (h - 8) / 21, pts = [[x, y]]; for (var i = 0; i < 400 && x < w - 2 && x > 0 && y > 0 && y < h; i++) { var d = vel(x, y), m = Math.hypot(d[0], d[1]) || 1; x += d[0] / m * 1.6; y += d[1] / m * 1.6; pts.push([x, y]); } out.push(poly(pts, ' stroke-width=".6"')); }
      v.forEach(function (c) { for (var r = 5; r < 26; r += 5) out.push('<circle fill="none" stroke-width=".7" cx="' + f(c[0]) + '" cy="' + f(c[1]) + '" r="' + r + '"/>'); out.push('<circle cx="' + f(c[0]) + '" cy="' + f(c[1]) + '" r="2.6" fill="currentColor"/>'); });
      return out.join('');
    },
    /* the Petersen graph, every edge covered twice by cycles */
    petersen: function (w, h) {
      var out = [], cx = w / 2, cy = h / 2 + 4, R = Math.min(w, h) * 0.45, O = [], I = [];
      for (var i = 0; i < 5; i++) { var a = -PI / 2 + i * 2 * PI / 5; O.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); I.push([cx + R * 0.45 * Math.cos(a), cy + R * 0.45 * Math.sin(a)]); }
      var E = []; for (var j = 0; j < 5; j++) { E.push([O[j], O[(j + 1) % 5]], [O[j], I[j]], [I[j], I[(j + 2) % 5]]); }
      E.forEach(function (e) { var dx = e[1][0] - e[0][0], dy = e[1][1] - e[0][1], m = Math.hypot(dx, dy), nx = -dy / m * 2.2, ny = dx / m * 2.2;
        out.push('<line stroke-width="1" x1="' + f(e[0][0] + nx) + '" y1="' + f(e[0][1] + ny) + '" x2="' + f(e[1][0] + nx) + '" y2="' + f(e[1][1] + ny) + '"/><line stroke-width="1" stroke-dasharray="3 2" x1="' + f(e[0][0] - nx) + '" y1="' + f(e[0][1] - ny) + '" x2="' + f(e[1][0] - nx) + '" y2="' + f(e[1][1] - ny) + '"/>'); });
      O.concat(I).forEach(function (p) { out.push('<circle cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="4" fill="currentColor"/>'); });
      return out.join('');
    },
    /* points of a triangular lattice patch; edges join pairs at distance exactly 1 */
    unitdist: function (w, h) {
      var out = [], s = Math.min(w, h) / 7.4, P = [], cx = w / 2, cy = h / 2;
      for (var q = -4; q <= 4; q++) for (var r = -4; r <= 4; r++) { var x = cx + s * (q + r / 2), y = cy + s * r * 0.866; if (Math.hypot(x - cx, (y - cy) * 1.15) < Math.min(w, h) * 0.47) P.push([x, y]); }
      for (var i = 0; i < P.length; i++) for (var j = i + 1; j < P.length; j++) { var d = Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]) / s; if (Math.abs(d - 1) < 1e-6 || Math.abs(d - Math.sqrt(3)) < 1e-6) out.push('<line stroke-width="' + (Math.abs(d - 1) < 1e-6 ? .9 : .35) + '" x1="' + f(P[i][0]) + '" y1="' + f(P[i][1]) + '" x2="' + f(P[j][0]) + '" y2="' + f(P[j][1]) + '"/>'); }
      P.forEach(function (p) { out.push('<circle cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="2.4" fill="currentColor"/>'); });
      return out.join('');
    },
    /* the upper half-plane: Farey tessellation (geodesics between neighbouring fractions) and, shaded,
       the fundamental domain of SL2(Z): |Re z| <= 1/2, |z| >= 1. Automorphic forms for GL2 live on this picture */
    langlands: function (w, h) {
      var out = [], base = h - 8, top = 4, S = Math.min((w - 12) / 3, (base - 6) / 1.12), cx = w / 2;
      function X(x) { return cx + x * S; }
      function g(a, b) { return b ? g(b, a % b) : Math.abs(a); }
      var yA = base - S * Math.sqrt(3) / 2;
      out.push('<path fill="currentColor" fill-opacity=".16" stroke="none" d="M' + f(X(-.5)) + ',' + top + ' L' + f(X(-.5)) + ',' + f(yA) + ' A' + f(S) + ',' + f(S) + ' 0 0 1 ' + f(X(.5)) + ',' + f(yA) + ' L' + f(X(.5)) + ',' + top + 'Z"/>');
      var fr = [];
      for (var q = 1; q <= 8; q++) for (var p = -2 * q; p <= 2 * q; p++) if (g(p, q) === 1 && Math.abs(p / q) <= 1.5 + 1e-9) fr.push([p, q]);
      fr.sort(function (a, b) { return a[0] / a[1] - b[0] / b[1]; });
      for (var i = 0; i < fr.length; i++) for (var j = i + 1; j < fr.length; j++) {
        var a = fr[i], c = fr[j]; if (Math.abs(a[0] * c[1] - c[0] * a[1]) !== 1) continue;
        var r = S * (c[0] / c[1] - a[0] / a[1]) / 2; if (r < 0.8) continue;
        var m = Math.max(a[1], c[1]);
        out.push('<path fill="none" stroke-width="' + (m <= 2 ? 1 : m <= 4 ? .6 : .4) + '" d="M' + f(X(a[0] / a[1])) + ',' + base + ' A' + f(r) + ',' + f(r) + ' 0 0 1 ' + f(X(c[0] / c[1])) + ',' + base + '"/>');
      }
      [-1, 0, 1].forEach(function (n) { out.push('<line stroke-width="1" x1="' + f(X(n)) + '" x2="' + f(X(n)) + '" y1="' + top + '" y2="' + base + '"/>'); });
      out.push('<path fill="none" stroke-width="1.6" d="M' + f(X(-.5)) + ',' + top + ' L' + f(X(-.5)) + ',' + f(yA) + ' A' + f(S) + ',' + f(S) + ' 0 0 1 ' + f(X(.5)) + ',' + f(yA) + ' L' + f(X(.5)) + ',' + top + '"/>');
      out.push('<line x1="6" x2="' + (w - 6) + '" y1="' + base + '" y2="' + base + '" stroke-width="1.2"/>');
      return out.join('');
    },
    /* the cusp y² = x³ and the smooth curve that resolves it */
    cusp: function (w, h) {
      var out = [], cx = w * 0.3, cy = h / 2, s = Math.min(w, h) * 0.22, up = [], dn = [];
      for (var x = 0; x <= 2.2; x += 0.01) { var y = Math.pow(x, 1.5); if (y * s > h / 2 - 4) break; up.push([cx + x * s, cy - y * s]); dn.push([cx + x * s, cy + y * s]); }
      out.push(poly(up.reverse().concat(dn), ' stroke-width="1.5"'), '<circle cx="' + cx + '" cy="' + cy + '" r="3.4" fill="currentColor"/>');
      var bx = w * 0.62, pts = []; for (var t = -1.6; t <= 1.6; t += 0.02) pts.push([bx + t * t * s * 0.35, cy - t * s * 0.55]);
      out.push(poly(pts, ' stroke-width="1.5"'), '<line stroke-width=".7" x1="' + f(bx - 10) + '" x2="' + f(w - 8) + '" y1="' + cy + '" y2="' + cy + '" stroke-dasharray="3 3"/>');
      out.push('<path fill="none" stroke-width=".8" d="M' + f(w * 0.56) + ',' + f(cy - h * 0.36) + ' q' + f(-w * 0.1) + ',-8 ' + f(-w * 0.18) + ',4"/><path fill="currentColor" stroke="none" d="M' + f(w * 0.38) + ',' + f(cy - h * 0.36 + 4) + 'l5,-5l1,6z"/>');
      return out.join('');
    },
    /* the shift operator on ℓ²: each basis vector moves one step */
    shift: function (w, h) {
      var out = [], n = 8, s = (w - 16) / n, rows = 4;
      for (var r = 0; r < rows; r++) { var y = 14 + r * (h - 28) / (rows - 1);
        for (var i = 0; i < n; i++) { var x = 8 + i * s; out.push('<rect x="' + f(x + 2) + '" y="' + f(y - 8) + '" width="' + f(s - 4) + '" height="16" stroke-width=".8" fill="' + (i === r * 2 % n ? 'currentColor' : 'none') + '"/>'); }
        if (r < rows - 1) { var x0 = 8 + (r * 2 % n) * s + s / 2, x1 = 8 + ((r + 1) * 2 % n) * s + s / 2, y2 = 14 + (r + 1) * (h - 28) / (rows - 1); out.push('<path fill="none" stroke-width=".9" d="M' + f(x0) + ',' + f(y + 9) + ' C' + f(x0) + ',' + f(y + 22) + ' ' + f(x1) + ',' + f(y2 - 22) + ' ' + f(x1) + ',' + f(y2 - 10) + '"/>'); } }
      out.push(T + ' x="' + (w - 10) + '" y="' + (h - 2) + '" text-anchor="end" stroke="none">… ℓ²</text>');
      return out.join('');
    },
    /* a convex body covered by 8 smaller shifted copies of itself */
    covering: function (w, h) {
      var out = [], cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.42, K = [];
      for (var i = 0; i < 9; i++) { var a = i / 9 * 2 * PI; K.push([Math.cos(a) * (1 + 0.15 * Math.cos(2 * a)), Math.sin(a) * (0.85 + 0.1 * Math.sin(3 * a))]); }
      var path = function (sx, ox, oy, sw, extra) { return '<polygon stroke-width="' + sw + '"' + (extra || '') + ' points="' + K.map(function (p) { return f(ox + p[0] * sx) + ',' + f(oy + p[1] * sx); }).join(' ') + '"/>'; };
      for (var k = 0; k < 8; k++) { var b = k / 8 * 2 * PI, d = k % 2 ? 0.48 : 0.38; out.push(path(R * 0.58, cx + R * d * Math.cos(b), cy + R * d * Math.sin(b), .6, ' fill="currentColor" fill-opacity=".1"')); }
      out.push(path(R, cx, cy, 1.6, ' fill="none"'));
      return out.join('');
    },
    /* Sendov: roots in the unit disc, a disc of radius 1 around one root holds a critical point */
    sendov: function (w, h) {
      var out = [], cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.3, roots = [[0.7, 0.4], [-0.5, 0.65], [-0.8, -0.3], [0.2, -0.85], [0.6, -0.5]], a = roots[0];
      out.push('<circle fill="none" stroke-width="1.3" cx="' + cx + '" cy="' + cy + '" r="' + f(R) + '"/>', '<circle fill="none" stroke-width=".8" stroke-dasharray="3 3" cx="' + f(cx + a[0] * R) + '" cy="' + f(cy - a[1] * R) + '" r="' + f(R) + '"/>');
      roots.forEach(function (p) { out.push('<circle cx="' + f(cx + p[0] * R) + '" cy="' + f(cy - p[1] * R) + '" r="3.2" fill="currentColor"/>'); });
      [[0.35, 0.15], [-0.3, 0.2], [-0.2, -0.45], [0.35, -0.55]].forEach(function (p) { out.push('<circle cx="' + f(cx + p[0] * R) + '" cy="' + f(cy - p[1] * R) + '" r="3.2" fill="none" stroke-width="1.3"/>'); });
      out.push('<line stroke-width=".8" x1="' + f(cx + a[0] * R) + '" y1="' + f(cy - a[1] * R) + '" x2="' + f(cx + 0.35 * R) + '" y2="' + f(cy - 0.15 * R) + '"/>');
      return out.join('');
    },
    /* a square grid pushed through a polynomial map with constant Jacobian */
    warp: function (w, h) {
      var out = [], cx = w / 2, cy = h / 2, s = Math.min(w, h) * 0.075, F = function (x, y) { return [x + 0.06 * y * y * y / 3, y + 0.08 * (x + 0.06 * y * y * y / 3) * (x + 0.06 * y * y * y / 3) * 0.25]; };
      for (var i = -5; i <= 5; i++) { var a = [], b = []; for (var t = -5; t <= 5.01; t += 0.1) { var p = F(i, t), q = F(t, i); a.push([cx + p[0] * s, cy + p[1] * s * 0.9]); b.push([cx + q[0] * s, cy + q[1] * s * 0.9]); }
        out.push(poly(a.filter(function (p) { return p[0] > 0 && p[0] < w && p[1] > 0 && p[1] < h; }), ' stroke-width=".7"'), poly(b.filter(function (p) { return p[0] > 0 && p[0] < w && p[1] > 0 && p[1] < h; }), ' stroke-width=".7"')); }
      return out.join('');
    },
  };
  var BY_FIELD = { 'Number theory': 'ulam', 'Algebra': 'matrix', 'Analysis': 'lissajous', 'Combinatorics': 'graph', 'Geometry & topology': 'knot',
    'Probability': 'walk', 'Logic & foundations': 'grid', 'Mathematical physics': 'loops', 'Other': 'collatz' };

  global.VIZ = {
    types: Object.keys(V),
    svg: function (p, w, h) {
      var type = (p.viz && V[p.viz]) ? p.viz : (BY_FIELD[p.field] || 'collatz');
      return '<svg viewBox="0 0 ' + w + ' ' + h + '" stroke="currentColor" stroke-linecap="round" aria-hidden="true">' + V[type](w, h, rng(p.id || 'x')) + '</svg>';
    }
  };
})(window);
