/* LAIF section (private edition): live figures and the three newest results, read from LAIF's README.
   Everything from the README is escaped; links only go to folders of the LAIF repository. If the
   README cannot be read, the block stays hidden and the rest of the section still stands. */
(function () {
  var box = document.getElementById('laifLive');
  if (!box) return;
  var RAW = 'https://raw.githubusercontent.com/ssenge/LAIF/main/README.md', TREE = 'https://github.com/ssenge/LAIF/tree/main/';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function cut(s, n) { s = s.replace(/\\([|*_`\\[\]])/g, '$1').replace(/\s+/g, ' ').trim(); if (s.length <= n) return s; var i = s.lastIndexOf(' ', n); return s.slice(0, i > n / 2 ? i : n).replace(/[,;:.]$/, '') + '…'; }
  function eu(d) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d); return m ? m[3] + '.' + m[2] + '.' + m[1] : ''; }
  fetch(RAW, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (md) {
    var st = /\*\*(\d+) results\*\*[^\n]*?highest ([\d.]+)/.exec(md);
    var rows = md.split('\n').filter(function (l) { return /^\| /.test(l); }).map(function (l) {
      return l.replace(/^\|\s*/, '').replace(/\s*\|\s*$/, '').split(' | ').map(function (c) { return c.trim(); });
    }).filter(function (c) { return c.length === 8 && /^\d{4}-\d{2}-\d{2}/.test(c[6]); });
    if (!st || !rows.length) return;
    rows.sort(function (a, b) { return a[6] < b[6] ? 1 : a[6] > b[6] ? -1 : 0; });
    var items = rows.slice(0, 3).map(function (c) {
      var m = /\]\((laif\/[\w.-]+\/?)\)/.exec(c[7]), href = m ? TREE + m[1] : 'https://ssenge.github.io/LAIF/';
      return '<li><a href="' + esc(href) + '" target="_blank" rel="noopener"><span class="lm">' + eu(c[6]) + ' · ' + esc(cut(c[0], 40)) + '</span><b>' + esc(cut(c[1], 120)) + '</b><span class="ls">' + esc(cut(c[4], 36)) + ' · score ' + esc(c[5]) + '</span></a></li>';
    }).join('');
    box.innerHTML = '<p class="laif-stat"><b>' + esc(st[1]) + '</b> results so far · highest score <b>' + esc(st[2]) + '</b> of 10 · the newest:</p><ol class="laif-latest">' + items + '</ol>';
    box.hidden = false;
  }).catch(function () { box.hidden = true; });
})();
