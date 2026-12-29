/* Hero animation: the Riemann zeta function on the critical line, zeta(1/2 + it), for 0 <= t <= 60.
   Values are computed (Euler–Maclaurin summation), not drawn by hand. Each time the curve passes
   through the origin it hits a nontrivial zero. */
(function () {
  'use strict';

  var B2K = [1 / 6, -1 / 30, 1 / 42, -1 / 30, 5 / 66, -691 / 2730, 7 / 6];

  /* zeta(sigma + it) by Euler–Maclaurin with N = 25 and 7 Bernoulli terms. */
  function zeta(sr, si) {
    var N = 25, re = 0, im = 0, n, l, m;
    for (n = 1; n < N; n++) {
      l = Math.log(n); m = Math.pow(n, -sr);
      re += m * Math.cos(si * l); im -= m * Math.sin(si * l);
    }
    var lN = Math.log(N), a = Math.pow(N, -sr);
    var nsr = a * Math.cos(si * lN), nsi = -a * Math.sin(si * lN);   // N^-s
    var pr = N * nsr, pi = N * nsi, dr = sr - 1, di = si, dd = dr * dr + di * di;
    re += (pr * dr + pi * di) / dd; im += (pi * dr - pr * di) / dd;   // N^(1-s) / (s-1)
    re += nsr / 2; im += nsi / 2;                                       // N^-s / 2
    var cr = sr, ci = si, fact = 2, npow = 1 / N, k, j, xr, t;
    for (k = 1; k <= B2K.length; k++) {
      if (k > 1) {
        for (j = 2 * k - 3; j <= 2 * k - 2; j++) {                      // times (s+j)
          xr = sr + j; t = cr * xr - ci * si; ci = cr * si + ci * xr; cr = t;
        }
        fact *= (2 * k - 1) * (2 * k);
      }
      var g = B2K[k - 1] / fact * npow;
      re += g * (cr * nsr - ci * nsi); im += g * (cr * nsi + ci * nsr);
      npow /= N * N;
    }
    return [re, im];
  }
  window.ZETA = zeta;

  var cv = document.getElementById('zeta');
  if (!cv || !cv.getContext) return;
  var ctx = cv.getContext('2d');

  var T_END = 60, DT = 0.01, pts = [];
  for (var tt = 0; tt <= T_END + 1e-9; tt += DT) pts.push(zeta(0.5, tt));
  var ZEROS = [14.134725, 21.022040, 25.010858, 30.424876, 32.935062, 37.586178, 40.918719,
    43.327073, 48.005151, 49.773832, 52.970321, 56.446248, 59.347044];

  var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  pts.forEach(function (p) {
    if (p[0] < minX) minX = p[0]; if (p[0] > maxX) maxX = p[0];
    if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1];
  });

  var W = 0, H = 0, S = 1, OX = 0, OY = 0, dpr = 1;
  function layout() {
    var r = cv.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    var padL = 12, padR = 12, padT = 34, padB = 40;
    S = Math.min((W - padL - padR) / (maxX - minX), (H - padT - padB) / (maxY - minY));
    OX = padL + (W - padL - padR - S * (maxX - minX)) / 2 - S * minX;
    OY = padT + (H - padT - padB - S * (maxY - minY)) / 2 + S * maxY;
  }
  function X(p) { return OX + S * p[0]; }
  function Y(p) { return OY - S * p[1]; }

  var ACC = '#ff6b3d', DUR = 15000, HOLD = 2600, FADE = 900;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function draw(tNow, fade) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.globalAlpha = 1;

    // axes through the origin
    ctx.strokeStyle = 'rgba(241,238,232,.16)'; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(8, OY + .5); ctx.lineTo(W - 8, OY + .5);
    ctx.moveTo(OX + .5, 26); ctx.lineTo(OX + .5, H - 30);
    ctx.stroke();
    ctx.fillStyle = 'rgba(241,238,232,.42)'; ctx.font = '10px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'left'; ctx.fillText('Re', W - 26, OY - 6);
    ctx.fillText('Im', OX + 6, 34);

    ctx.globalAlpha = fade;
    var n = Math.max(1, Math.min(pts.length - 1, Math.floor(tNow / DT)));

    // the curve so far: faint, then a bright tail
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(241,238,232,.38)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(X(pts[0]), Y(pts[0]));
    for (var i = 1; i <= n; i++) ctx.lineTo(X(pts[i]), Y(pts[i]));
    ctx.stroke();
    var tail = Math.max(0, n - 260);
    ctx.strokeStyle = ACC; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(X(pts[tail]), Y(pts[tail]));
    for (i = tail + 1; i <= n; i++) ctx.lineTo(X(pts[i]), Y(pts[i]));
    ctx.stroke();

    // zeros reached so far: a pulse at the origin
    var found = 0, last = null;
    ZEROS.forEach(function (z) {
      if (z > tNow) return;
      found++; last = z;
      var age = (tNow - z) / (T_END / DUR * 1000);   // seconds since the curve hit this zero
      if (age < 1.4 && !reduce) {
        ctx.strokeStyle = 'rgba(255,107,61,' + (1 - age / 1.4) * .9 + ')'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(OX, OY, 4 + age * 26, 0, Math.PI * 2); ctx.stroke();
      }
    });
    ctx.fillStyle = found ? ACC : 'rgba(241,238,232,.5)';
    ctx.beginPath(); ctx.arc(OX, OY, 2.6, 0, Math.PI * 2); ctx.fill();

    // head
    var h = pts[n];
    ctx.fillStyle = '#fff'; ctx.shadowColor = ACC; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(X(h), Y(h), 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;

    // read-outs
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(241,238,232,.86)'; ctx.font = 'italic 17px "STIX Two Math", "Cambria Math", "Times New Roman", serif';
    ctx.fillText('ζ(½ + it)', 10, 18);
    ctx.font = '11px ui-monospace, Menlo, monospace'; ctx.fillStyle = 'rgba(241,238,232,.55)';
    ctx.fillText('t = ' + (reduce ? T_END : tNow).toFixed(2), 10, H - 22);
    ctx.fillStyle = found ? ACC : 'rgba(241,238,232,.55)';
    ctx.fillText(found + ' zero' + (found === 1 ? '' : 's') + ' on the critical line', 10, H - 7);
    if (last !== null) {
      ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(241,238,232,.55)';
      ctx.fillText('ρ = ½ + ' + last.toFixed(4) + 'i', W - 10, H - 7);
    }
  }

  var start = null, raf = 0, running = false, visible = true;
  function frame(now) {
    if (start === null) start = now;
    var e = now - start, cycle = DUR + HOLD + FADE;
    if (e > cycle) { start = now; e = 0; }
    var tNow = Math.min(T_END, e / DUR * T_END);
    var fade = e > DUR + HOLD ? 1 - (e - DUR - HOLD) / FADE : 1;
    draw(tNow, fade);
    raf = requestAnimationFrame(frame);
  }
  function play() {
    if (running || reduce || !visible || document.hidden) return;
    running = true; start = null; raf = requestAnimationFrame(frame);
  }
  function pause() { running = false; cancelAnimationFrame(raf); }

  layout();
  if (reduce) draw(T_END, 1); else play();

  var rt;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () { layout(); if (reduce) draw(T_END, 1); }, 120);
  });
  document.addEventListener('visibilitychange', function () { document.hidden ? pause() : play(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting; visible ? play() : pause();
    }).observe(cv);
  }
})();
