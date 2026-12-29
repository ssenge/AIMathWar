/* AI Math War. One script for the three pages (body data-page = home | problems | background).
   Everything renders from data/*.json, the files a daily update rewrites. */
(function () {
  'use strict';

  var STATUS = [
    { id: 'claimed', label: 'Claimed', step: 1, hex: '#b9a8cc', d: 'Announced or posted. Nobody independent has checked it yet.' },
    { id: 'formalized', label: 'Machine-checked', step: 2, hex: '#3ccbb0', d: 'A computer has checked the proof in Lean or similar. People still have to confirm the formal statement says what the conjecture says.' },
    { id: 'under_review', label: 'Experts checking', step: 3, hex: '#e0a93b', d: 'Specialists are working through it; reactions pending or mixed.' },
    { id: 'accepted', label: 'Accepted', step: 4, hex: '#6fdc7a', d: 'Named independent experts or a journal accept the result.' },
    { id: 'disputed', label: 'Disputed', step: 0, hex: '#ff6b6b', d: 'Credible gaps, a wrong formal statement, or the result was already known.' },
    { id: 'withdrawn', label: 'Withdrawn', step: 0, hex: '#8a8392', d: 'Retracted or refuted.' }
  ];
  var ST = {}; STATUS.forEach(function (s) { ST[s.id] = s; });
  var PALETTE = ['#8e9bff', '#f7c843', '#5ed3a8', '#ff7f6b', '#c5e85c', '#f6a36b', '#8be07a', '#f09ad8', '#7fd4f5', '#e4dccb'];
  var LAB_COL = { 'OpenAI': '#1d1b19', 'Anthropic': '#c8562b', 'Google DeepMind': '#1f5f99', 'Google Research': '#3d8a4a', 'Harmonic': '#7a5195', 'Math Inc': '#2f8064', 'Academic + AI': '#8a7f72', 'Epoch AI': '#b38f2a', 'Anonymous': '#9c4f6e', 'Several labs': '#5b8fa8' };
  var LAB_MORE = ['#b38f2a', '#5b8fa8', '#9c4f6e', '#607a3a'];
  var NEWS_T = { claim: ['Claim', '#b9a8cc'], verification: ['Verified', '#3ccbb0'], dispute: ['Dispute', '#ff6b6b'], paper: ['Paper', 'var(--light)'], analysis: ['Analysis', '#f7c843'], milestone: ['Milestone', '#6fdc7a'] };
  var RESULT = { full_proof: 'Full proof', partial: 'Partial result', special_case: 'Special case', disproof: 'Disproof', counterexample: 'Counterexample', conditional: 'Conditional proof', improved_bound: 'Improved bound' };
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  // today in the viewer's time zone; never earlier than the data (set again after loading)
  var TODAY = (function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })(new Date());

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var has = function (id) { return document.getElementById(id); };
  var PAGE = document.body.getAttribute('data-page') || 'home', STEP = 24;
  var state = { all: [], news: [], q: '', field: '', lab: '', status: '', sort: 'score', view: 'posters', range: 'all', allNews: false, limit: STEP };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  // formulas are our own JSON with a few tags; everything else stays escaped
  function math(s) {
    return esc(s).replace(/&lt;(\/?)(i|b|sub|sup|small)&gt;/g, '<$1$2>').replace(/&lt;span class=&quot;(sum|frac)&quot;&gt;/g, '<span class="$1">')
      .replace(/&lt;(\/?)span&gt;/g, '<$1span>').replace(/&amp;(lt|gt|amp);/g, '&$1;');
  }
  function eu(d) { if (!d) return '–'; var p = d.split('-'); return p[2] + '.' + p[1] + '.' + p[0]; }
  function nice(d) { if (!d) return ''; var p = d.split('-'); return +p[2] + ' ' + MON[+p[1] - 1] + ' ' + p[0]; }
  function age(p) { return p.posed_year ? (+(p.announced || TODAY).slice(0, 4)) - p.posed_year : null; }
  // one problem can carry claims from several labs; rival claims read "A vs B"
  function claimsOf(p) { return p.claims && p.claims.length ? p.claims : [{ org: (p.ai && p.ai.org) || 'Unknown', system: p.ai && p.ai.system, humans: p.ai && p.ai.humans, announced: p.announced, status: p.status }]; }
  function labsOf(p) { return p.labs && p.labs.length ? p.labs : [(p.ai && p.ai.org) || 'Unknown']; }
  function lab(p) { return labsOf(p).join(p.contested ? ' vs ' : ' × '); }
  function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  function colorOf(p) { return p.color || PALETTE[hash(p.id) % PALETTE.length]; }
  function labColor(l, labs) { return LAB_COL[l] || LAB_MORE[Math.max(0, labs.indexOf(l)) % LAB_MORE.length]; }
  function stamp(st) {
    var s = ST[st] || ST.claimed, cls = s.step === 0 ? ' bad' : (s.id === 'formalized' || s.id === 'accepted' ? ' checked' : '');
    return '<span class="stamp' + cls + '">' + [1, 2, 3, 4].map(function (n) { return '<i class="' + (n <= s.step ? 'on' : '') + '"></i>'; }).join('') + s.label + '</span>';
  }

  /* ---------- poster ---------- */
  function fmtS(v) { return String(v).replace('.0', ''); }
  function scoreHtml(p) {
    if (p.score == null) return '';
    return '<span class="score" title="Importance score ' + fmtS(p.score) + ' of 10, if correct"><b>' + fmtS(p.score) + '</b><small>/10</small><span class="sbar"><i style="width:' + (p.score * 10) + '%"></i></span></span>';
  }
  function labRow(p) {
    return '<div class="pst-lab">' + labsOf(p).map(function (l, i) { return (i ? '<em>' + (p.contested ? 'vs' : '&amp;') + '</em>' : '') + '<span>' + LABS.mark(l) + esc(l) + '</span>'; }).join('') + '</div>';
  }
  // Clay Millennium Prize Problems: a band across the top of the poster, or a small label for partial results
  function milHtml(p, mini) {
    var m = p.millennium; if (!m) return '';
    if (m.level === 'full') return '<div class="pst-mil"><span><i aria-hidden="true">★</i>' + esc(m.label) + '</span></div>';
    return mini ? '' : '<div class="pst-mil part"><span><i aria-hidden="true">☆</i>' + esc(m.label) + '</span></div>';
  }
  // modes: wall (highlights), mini (latest-results strip), grid (board), full (detail view)
  function poster(p, mode, col) {
    var thumb = mode === 'thumb'; if (thumb) mode = 'mini';   // thumb: a non-clickable mini card used as a picture
    var full = mode === 'full', mini = mode === 'mini', cap = p.viz_caption || [];
    var still = full || thumb, tag = still ? 'div' : 'button type="button"';
    var mil = p.millennium && p.millennium.level === 'full';
    return '<' + tag + ' class="pst' + (mini ? ' mini' : '') + (mil ? ' is-mil' : '') + '"' + (thumb ? '' : ' data-open="' + esc(p.id) + '"') + ' style="--c:' + (col || colorOf(p)) + '">' +
      milHtml(p, mini) +
      '<div class="pst-top"><span class="pst-area">' + esc(p.field) + '</span><span>' + nice(p.announced) + '</span></div>' +
      labRow(p) +
      '<h3' + (full ? ' id="mTitle"' : '') + '>' + esc(p.name) + '</h3>' +
      ((mode === 'wall' || full) && p.hook ? '<p class="pst-hook">' + esc(p.hook) + '</p>' : '') +
      (!mini && p.formula ? '<div class="pst-f">' + math(p.formula) + '</div>' : '') +
      '<div class="pst-viz">' + VIZ.svg(p, 280, full ? 200 : mini ? 96 : (mode === 'grid' ? 150 : 172)) + '</div>' +
      (mini ? '' : '<div class="pst-cap"><span>' + esc(cap[0] || p.field) + '</span><span>' + esc(cap[1] || (p.posed_year ? 'posed ' + p.posed_year : '')) + '</span></div>') +
      ((mode === 'wall' || full) && p.formula_small ? '<div class="pst-small">' + math(p.formula_small) + '</div>' : '') +
      (mini || !p.why ? '' : '<p class="pst-why"><span>Why it matters</span>' + esc(p.why) + '</p>') +
      '<div class="pst-foot">' + scoreHtml(p) + stamp(p.status) + '</div>' +
      '</' + (still ? 'div' : 'button') + '>';
  }
  // neighbouring posters never share a colour
  function colours(list) { var prev = ''; return list.map(function (p) { var c = colorOf(p), i = PALETTE.indexOf(c); if (c === prev) c = PALETTE[(i + 1) % PALETTE.length]; prev = c; return c; }); }

  /* ---------- load ---------- */
  function getJSON(u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); }); }
  var loads = [getJSON('data/problems.json'), has('feed') ? getJSON('data/news.json') : Promise.resolve({ news: [] })];
  Promise.all(loads).then(function (d) {
    state.all = d[0].problems; state.news = d[1].news; state.newsUpdated = d[1].updated;
    [d[0].updated, d[1].updated].forEach(function (u) { if (u && u > TODAY) TODAY = u; });
    if (has('updated')) has('updated').textContent = eu(d[0].updated);
    if (has('footUpdated')) has('footUpdated').textContent = 'Updated ' + eu(d[0].updated);
    if (has('raceChecked')) has('raceChecked').textContent = eu(d[0].updated);
    renderAll(); openFromHash();
    var tgt = /^#[a-z]+$/.test(location.hash) && document.querySelector(location.hash); if (tgt) tgt.scrollIntoView();
  }).catch(function () {
    var box = has('posters') || has('wall') || has('bgBody');
    if (box) box.insertAdjacentHTML('beforebegin', '<p class="empty">The data could not be loaded. Reload the page.</p>');
  });
  if (has('bgBody')) getJSON('data/background.json').then(renderBackground).catch(function () { has('bgBody').innerHTML = '<p class="empty">The background could not be loaded. Reload the page.</p>'; });

  /* ---------- nav search ---------- */
  function initNavSearch() {
    var form = has('navSearch'), inp = has('navQ'), box = has('navHits');
    if (!form) return;
    function close() { box.hidden = true; inp.setAttribute('aria-expanded', 'false'); }
    function show() {
      var q = inp.value.trim();
      if (!q || !state.all.length) { close(); return; }
      var r = ranked(q, state.all);
      box.innerHTML = (r.length ? r.slice(0, 6).map(function (p) {
        return '<button type="button" role="option" data-open="' + esc(p.id) + '"><b>' + esc(p.name) + '</b><span>' + esc(lab(p)) + ' · ' + esc(p.field) + ' · score ' + p.score + '</span></button>';
      }).join('') : '<p>No problem matches.</p>') +
        (r.length > 6 ? '<a href="problems.html?q=' + encodeURIComponent(q) + '">All ' + r.length + ' matches →</a>' : '');
      box.hidden = false; inp.setAttribute('aria-expanded', 'true');
    }
    inp.addEventListener('input', show);
    inp.addEventListener('focus', show);
    form.addEventListener('keydown', function (e) {
      var items = [].slice.call(box.querySelectorAll('button, a')), i = items.indexOf(document.activeElement);
      if (e.key === 'Escape') { close(); inp.focus(); }
      else if (e.key === 'ArrowDown' && items.length) { e.preventDefault(); items[Math.min(i + 1, items.length - 1)].focus(); }
      else if (e.key === 'ArrowUp' && i >= 0) { e.preventDefault(); (i ? items[i - 1] : inp).focus(); }
    });
    box.addEventListener('click', function (e) { if (e.target.closest('[data-open]')) { close(); inp.blur(); } });
    document.addEventListener('click', function (e) { if (!form.contains(e.target)) close(); });
  }
  initNavSearch();

  function renderAll() {
    if (PAGE === 'home') { renderTally(); renderMillennium(); renderWall(); renderStrip(); renderNews(); renderRace(); renderExplore(); renderScoreDist(); }
    if (PAGE === 'problems') { initFilters(); renderBoard(); renderLadder(); }
    renderMonths();
  }

  /* ---------- background ---------- */
  function ext(url, label) { return '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(label) + ' ↗</a>'; }
  function renderBackground(b) {
    var e = b.economist || {};
    $('#clip').innerHTML = '<p class="clip-k">' + esc(e.kicker) + '</p><h3>“' + esc(e.title) + '”</h3><p>' + esc(e.text) + '</p>' +
      '<div class="clip-stats">' + (e.stats || []).map(function (x) { return '<div><b>' + esc(x.value) + '</b><span>' + esc(x.label) + '</span></div>'; }).join('') + '</div>' +
      '<p class="clip-note">' + esc(e.data_note) + '</p><p class="clip-links">' + (e.links || []).map(function (l) { return ext(l.url, l.label); }).join('') + '</p>';
    $('#own').innerHTML = '<p class="clip-k">This page · our own count</p><h3>The same jump, checked</h3><div class="clip-chart"><p class="clip-ct">Problems per month of the first claim</p><p class="clip-cs">Coloured by how far the best claim is checked today</p><svg id="monthSvg" role="img" aria-label="Problems per month by verification status"></svg><div class="clip-leg" id="monthLeg"></div></div><p class="clip-take" id="monthTake"></p>';
    $('#voices').innerHTML = (b.voices || []).map(function (v) {
      return '<blockquote><p>“' + esc(v.quote) + '”</p><cite><b>' + esc(v.name) + '</b> · ' + esc(v.role) + (v.url ? ' · ' + ext(v.url, 'source') : '') + '</cite></blockquote>';
    }).join('');
    var cr = b.critics || [];
    has('critics-sec').hidden = !cr.length;
    has('critics').innerHTML = cr.map(function (c) {
      return '<li' + (c.featured ? ' class="feat"' : '') + '><div class="cr-k"><span class="mono">' + esc(c.kind) + '</span><time>' + eu(c.date) + '</time></div><h4>' + esc(c.title) + '</h4><p>' + esc(c.text) + '</p>' +
        (c.quote ? '<blockquote>“' + esc(c.quote) + '”<cite>' + esc(c.speaker) + '</cite></blockquote>' : '') + (c.url ? ext(c.url, c.source || 'Source') : '') + '</li>';
    }).join('');
    $('#faults').innerHTML = (b.faultlines || []).map(function (f, i) {
      return '<li><span class="mono">' + String(i + 1).padStart(2, '0') + '</span><h4>' + esc(f.title) + '</h4><p>' + esc(f.text) + '</p>' + (f.url ? ext(f.url, f.source || 'Source') : '') + '</li>';
    }).join('');
    renderMonths();
  }
  // our answer to the Economist chart: the same acceleration, with the checking gap visible
  function renderMonths() {
    var svg = document.getElementById('monthSvg'); if (!svg || !state.all.length) return;
    var groups = [['accepted', 'Accepted', '#1d1b19'], ['formalized', 'Machine-checked', '#a3161c'], ['under_review', 'Experts checking', '#d79a2b'], ['claimed', 'Claimed', '#cbbfae'], ['bad', 'Disputed or withdrawn', '#8a8392']];
    var gi = function (st) { return st === 'disputed' || st === 'withdrawn' ? 4 : ['accepted', 'formalized', 'under_review', 'claimed'].indexOf(st); };
    var months = {}, ds = state.all.map(function (p) { return p.first_announced || p.announced; }).filter(Boolean).sort();
    if (!ds.length) return;
    var y0 = +ds[0].slice(0, 4), m0 = +ds[0].slice(5, 7) - 1, y1 = +TODAY.slice(0, 4), m1 = +TODAY.slice(5, 7) - 1, keys = [];
    for (var y = y0, m = m0; y < y1 || (y === y1 && m <= m1); m++) { if (m > 11) { m = 0; y++; if (y > y1) break; } keys.push(y + '-' + String(m + 1).padStart(2, '0')); }
    keys.forEach(function (k) { months[k] = [0, 0, 0, 0, 0]; });
    state.all.forEach(function (p) { var d = p.first_announced || p.announced, i = gi(p.status); if (d && months[d.slice(0, 7)] && i >= 0) months[d.slice(0, 7)][i]++; });
    var max = Math.max.apply(null, keys.map(function (k) { return months[k].reduce(function (a, b) { return a + b; }, 0); }));
    var top = Math.max(5, Math.ceil(max / 5) * 5), W = 520, H = 230, L = 28, R = 6, T = 10, B = 28, bw = (W - L - R) / keys.length, out = [];
    for (var v = 0; v <= top; v += 5) { var yy = T + (1 - v / top) * (H - T - B); out.push('<line x1="' + L + '" x2="' + (W - R) + '" y1="' + yy + '" y2="' + yy + '" stroke="' + (v ? '#d9d0c2' : '#1d1b19') + '"/><text x="' + (L - 6) + '" y="' + (yy + 4) + '" text-anchor="end" font-size="11" fill="#6e665d">' + v + '</text>'); }
    keys.forEach(function (k, i) {
      var x = L + i * bw + bw * 0.18, w = bw * 0.64, acc = 0, tot = months[k].reduce(function (a, b) { return a + b; }, 0);
      months[k].forEach(function (n, g) {
        if (!n) return; var h = n / top * (H - T - B), yb = H - B - acc - h; acc += h;
        out.push('<rect x="' + x.toFixed(1) + '" y="' + yb.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" fill="' + groups[g][2] + '"><title>' + MON[+k.slice(5) - 1] + ' ' + k.slice(0, 4) + ': ' + n + ' ' + groups[g][1].toLowerCase() + '</title></rect>');
      });
      if (tot) out.push('<text x="' + (x + w / 2).toFixed(1) + '" y="' + (H - B - acc - 5).toFixed(1) + '" text-anchor="middle" font-size="12" font-weight="700">' + tot + '</text>');
      out.push('<text x="' + (x + w / 2).toFixed(1) + '" y="' + (H - 9) + '" text-anchor="middle" font-size="11.5"' + (k.slice(5) === '01' || i === 0 ? ' font-weight="700"' : '') + '>' + MON[+k.slice(5) - 1] + (k.slice(5) === '01' || i === 0 ? ' ' + k.slice(2, 4) : '') + '</text>');
    });
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.innerHTML = out.join('');
    var n = function (st) { return state.all.filter(function (p) { return st.indexOf(p.status) >= 0; }).length; };
    $('#monthTake').textContent = 'Of ' + state.all.length + ' problems on this page, experts have accepted ' + n(['accepted']) + ' and a computer has checked ' + n(['formalized']) + '. The other ' + (state.all.length - n(['accepted', 'formalized'])) + ' are claims, under review, disputed or withdrawn.';
    $('#monthLeg').innerHTML = groups.map(function (g) { return '<span><i style="background:' + g[2] + '"></i>' + g[1] + '</span>'; }).join('');
  }
  function byNew(a, b) { return (b.announced || '').localeCompare(a.announced || '') || a.fame - b.fame; }

  // the seven Clay Millennium Prize Problems: who solved or claimed each, AI against humans
  var MIL = [
    { id: null, name: 'Poincaré Conjecture', human: { who: 'Grigori Perelman', date: '2002-11-11', check: 'Proof accepted · Clay Prize 2010, Perelman turned down the money' } },
    { id: 'navier-stokes', name: 'Navier–Stokes' },
    { id: 'riemann-hypothesis', name: 'Riemann Hypothesis' },
    { id: 'bsd-conjecture', name: 'Birch–Swinnerton-Dyer' },
    { id: 'yang-mills', name: 'Yang–Mills and Mass Gap', part: 'Existence half claimed by AI' },
    { id: 'hodge-conjecture-cm', name: 'Hodge Conjecture', part: 'Special cases claimed by AI' },
    { id: null, name: 'P vs NP', link: { href: 'https://pequalnp.com/', text: 'Public AI attempt: OpenGoat' } }
  ];
  function renderMillennium() {
    var box = has('milGrid'); if (!box) return;
    var byId = {}; state.all.forEach(function (p) { byId[p.id] = p; });
    var rows = MIL.map(function (m) {
      var p = m.id && byId[m.id], full = p && p.millennium && p.millennium.level === 'full';
      return { m: m, p: p, kind: m.human ? 'hu' : full ? 'ai' : 'open' };
    });
    var ai = rows.filter(function (r) { return r.kind === 'ai'; }).sort(function (a, b) { return a.p.announced.localeCompare(b.p.announced); });
    var hu = rows.filter(function (r) { return r.kind === 'hu'; }), open = rows.filter(function (r) { return r.kind === 'open'; });
    has('milAi').textContent = ai.length; has('milHu').textContent = hu.length;
    box.innerHTML = hu.concat(ai, open).map(function (r) {
      var m = r.m, p = r.p;
      if (r.kind === 'hu') return '<div class="mt mt-hu"><span class="mt-k">Humans</span><h3>' + esc(m.name) + '</h3><p class="mt-by">' + esc(m.human.who) + ' · ' + nice(m.human.date) + '</p><p class="mt-ck">' + esc(m.human.check) + '</p></div>';
      if (r.kind === 'ai') {
        // the lab of the claim the date belongs to first, later rival claims below it
        var cs = claimsOf(p), head = cs.filter(function (c) { return c.announced === p.announced; })[0] || cs[0];
        var later = cs.filter(function (c) { return c !== head && c.org !== head.org && c.announced > p.announced; });
        return '<button type="button" class="mt mt-ai" data-open="' + esc(p.id) + '"><span class="mt-k">AI</span><h3>' + esc(m.name) + '</h3><p class="mt-by">' + esc(head.org) + ' · ' + nice(p.announced) + '</p>' +
          (later.length ? '<p class="mt-also">' + later.map(function (c) { return 'then ' + esc(c.org) + ', ' + nice(c.announced).slice(0, -5); }).join('<br>') + '</p>' : '') + '<p class="mt-ck">' + stamp(p.status) + '</p></button>';
      }
      var note = p && m.part ? esc(m.part) + ' (' + esc(labsOf(p).join(' & ')) + ')' : 'No claim yet';
      if (!p && m.link) note += '<br><a class="mt-link" href="' + esc(m.link.href) + '" target="_blank" rel="noopener">' + esc(m.link.text) + ' ↗</a>';
      return '<' + (p ? 'button type="button" data-open="' + esc(p.id) + '"' : 'div') + ' class="mt mt-open"><span class="mt-k">Open</span><h3>' + esc(m.name) + '</h3><p class="mt-by">' + note + '</p></' + (p ? 'button' : 'div') + '>';
    }).join('');
  }
  function renderTally() {
    var a = state.all, c = function (ids) { return a.filter(function (p) { return ids.indexOf(p.status) >= 0; }).length; };
    var labs = {}; a.forEach(function (p) { labsOf(p).forEach(function (l) { labs[l] = 1; }); });
    var rival = a.filter(function (p) { return p.contested; }).length;
    $('#tally').innerHTML = [
      [a.length, 'problems on the board'],
      [c(['formalized', 'accepted']), '<i style="background:#3ccbb0"></i>checked by machine or experts'],
      [c(['claimed', 'under_review']), '<i style="background:#b9a8cc"></i>claimed or under review'],
      [c(['disputed', 'withdrawn']), '<i style="background:#ff6b6b"></i>disputed or withdrawn']
    ].map(function (t) { return '<div><dt>' + t[0] + '</dt><dd>' + t[1] + '</dd></div>'; }).join('');
    var first = a.map(function (p) { return p.first_announced || p.announced; }).filter(Boolean).sort()[0];
    $('#heroCount').textContent = Object.keys(labs).length + ' labs · ' + rival + ' rival claims' + (first ? ' · since ' + MON[+first.slice(5, 7) - 1] + ' ' + first.slice(0, 4) : '');
  }
  // highlights: only the 10/10 results, newest first; the row disappears if there are none
  function renderWall() {
    var list = state.all.filter(function (p) { return p.score === 10; }).sort(byNew), cols = colours(list);
    has('wallHead').hidden = has('wall').hidden = !list.length;
    $('#wall').innerHTML = list.map(function (p, i) { return poster(p, 'wall', cols[i]); }).join('');
  }
  function renderStrip() {
    var list = state.all.slice().sort(byNew).slice(0, 12), cols = colours(list);
    $('#strip').innerHTML = list.map(function (p, i) { return poster(p, 'mini', cols[i]); }).join('');
    has('allCount').textContent = state.all.length;
  }
  function renderExplore() {
    var cnt = {}; state.all.forEach(function (p) { cnt[p.field] = (cnt[p.field] || 0) + 1; });
    has('xProblems').textContent = state.all.length + ' problems on the board';
    var th = state.all.slice().sort(function (a, b) { return (b.score || 0) - (a.score || 0) || byNew(a, b); }).slice(0, 3), tc = colours(th);
    has('xThumbs').innerHTML = th.map(function (p, i) { return poster(p, 'thumb', tc[i]); }).join('');
    has('xFields').innerHTML = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; }).map(function (f) { return '<i>' + esc(f) + ' <small>' + cnt[f] + '</small></i>'; }).join('');
  }
  function renderScoreDist() {
    // bars only for the range of scores actually given (lowest whole score up to 10)
    var sc = state.all.map(function (p) { return p.score; }).filter(function (v) { return v != null; });
    var lo = sc.length ? Math.floor(Math.min.apply(null, sc)) : 0, b = [];
    for (var v = lo; v <= 10; v++) b.push(0);
    sc.forEach(function (v) { b[Math.floor(v) - lo]++; });
    var max = Math.max.apply(null, b) || 1;
    has('scoreDist').innerHTML = '<p class="mono">Problems on this page per score</p><div class="sd">' + b.map(function (n, v) {
      var s = v + lo; return '<div title="' + n + ' with score ' + s + (s < 10 ? ' or ' + s + '.5' : '') + '"><span>' + (n || '') + '</span><i style="height:' + (n / max * 100) + '%"></i><b>' + s + (s < 10 ? '–' + s + '.5' : '') + '</b></div>';
    }).join('') + '</div>';
  }
  function renderLadder() {
    var cnt = {}; state.all.forEach(function (p) { cnt[p.status] = (cnt[p.status] || 0) + 1; });
    var li = function (s, off) { return '<li class="' + (off ? 'off' : '') + '" style="--c:' + s.hex + '"><div class="bar"></div><b>' + s.label + '<span>' + (cnt[s.id] || 0) + '</span></b><p>' + s.d + '</p></li>'; };
    $('#ladder').innerHTML = STATUS.slice(0, 4).map(function (s) { return li(s); }).join('') + '<li class="gap" aria-hidden="true"></li>' + STATUS.slice(4).map(function (s) { return li(s, 1); }).join('');
  }

  /* ---------- news ---------- */
  function renderNews() {
    var byId = {}; state.all.forEach(function (p) { byId[p.id] = p; });
    var list = state.allNews ? state.news : state.news.slice(0, 6);
    $('#feed').innerHTML = list.map(function (n) {
      var t = NEWS_T[n.type] || ['News', 'var(--light)'];
      var refs = (n.problem_ids || []).filter(function (id) { return byId[id]; }).map(function (id) { return '<button type="button" class="ref" data-open="' + esc(id) + '" style="--c:' + colorOf(byId[id]) + '"><i></i>' + esc(byId[id].name) + '</button>'; }).join('');
      var src = n.source && n.source.url ? '<a href="' + esc(n.source.url) + '" target="_blank" rel="noopener">' + esc(n.source.publisher || 'Source') + ' ↗</a>' : '';
      return '<li style="--c:' + t[1] + '"><div><time>' + eu(n.date) + '</time><span class="type">' + t[0] + '</span></div><div><h3>' + esc(n.headline) + '</h3><p>' + esc(n.summary) + '</p>' +
        ((refs || src) ? '<div class="refs">' + refs + src + '</div>' : '') + '</div></li>';
    }).join('');
    $('#moreNews').hidden = state.news.length <= 6;
    $('#moreNews').textContent = state.allNews ? 'Show fewer' : 'Show all ' + state.news.length + ' news';
    $('#newsMeta').textContent = state.news.length ? 'updated ' + eu(state.newsUpdated || state.news[0].date) : '';
  }

  /* ---------- board ---------- */
  function initFilters() {
    var labs = {}; state.all.forEach(function (p) { labsOf(p).forEach(function (l) { labs[l] = 1; }); });
    $('#fLab').innerHTML = '<option value="">All labs</option>' + Object.keys(labs).sort().map(function (l) { return '<option>' + esc(l) + '</option>'; }).join('');
    $('#fStatus').innerHTML = '<option value="">All statuses</option>' + STATUS.map(function (s) { return '<option value="' + s.id + '">' + s.label + '</option>'; }).join('');
    renderChips();
    has('fSort').value = state.sort;
    var q0 = new URLSearchParams(location.search).get('q');
    if (q0) { state.q = q0.trim(); has('q').value = state.q; }
  }
  function renderChips() {
    var cnt = {}; state.all.forEach(function (p) { cnt[p.field] = (cnt[p.field] || 0) + 1; });
    $('#fieldChips').innerHTML = '<button type="button" class="chip' + (state.field ? '' : ' on') + '" data-field="">All fields<small>' + state.all.length + '</small></button>' +
      Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; }).map(function (f) { return '<button type="button" class="chip' + (state.field === f ? ' on' : '') + '" data-field="' + esc(f) + '">' + esc(f) + '<small>' + cnt[f] + '</small></button>'; }).join('');
  }
  function haystack(p) {
    return [p.name, (p.aka || []).join(' '), p.field, lab(p), p.posed_by, p.hook, p.statement_plain].concat(claimsOf(p).map(function (c) { return [c.system, c.humans].join(' '); })).join(' ');
  }
  function matcher(q) {
    var words = q.toLowerCase().split(/\s+/).filter(Boolean).map(function (w) { return new RegExp('(^|[^a-z0-9])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'); });
    return function (p) { var h = haystack(p); return words.every(function (re) { return re.test(h); }); };
  }
  // name or abbreviation hits come before hits in the text, then by score
  function ranked(q, list) {
    var words = q.toLowerCase().split(/\s+/).filter(Boolean), hit = matcher(q);
    function title(p) { var n = (p.name + ' ' + (p.aka || []).join(' ')).toLowerCase(); return words.every(function (w) { return new RegExp('(^|[^a-z0-9])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(n); }) ? 1 : 0; }
    return list.filter(hit).sort(function (a, b) { return title(b) - title(a) || (b.score || 0) - (a.score || 0); });
  }
  function filtered() {
    var hit = state.q ? matcher(state.q) : null;
    return state.all.filter(function (p) {
      if (state.field && p.field !== state.field) return false;
      if (state.lab && labsOf(p).indexOf(state.lab) < 0) return false;
      if (state.status && p.status !== state.status) return false;
      if (hit && !hit(p)) return false;
      return true;
    }).sort(function (a, b) {
      if (state.sort === 'score') return (b.score || 0) - (a.score || 0) || byNew(a, b);
      if (state.sort === 'old') return (a.posed_year || 9999) - (b.posed_year || 9999);
      return byNew(a, b);
    });
  }
  function renderBoard() {
    var r = filtered(), cols = colours(r);
    $('#boardMeta').textContent = r.length + ' of ' + state.all.length;
    $('#empty').hidden = r.length > 0;
    $('#posters').hidden = state.view !== 'posters'; $('#table').hidden = state.view !== 'table';
    // posters come in pages of 24 so the board stays short however many problems there are
    var more = has('moreBoard'), shown = r.slice(0, state.limit);
    more.hidden = state.view !== 'posters' || r.length <= state.limit;
    more.textContent = 'Show ' + Math.min(STEP, r.length - state.limit) + ' more · ' + (r.length - state.limit) + ' left';
    if (state.view === 'posters') $('#posters').innerHTML = shown.map(function (p, i) { return poster(p, 'grid', cols[i]); }).join('');
    else $('#table').innerHTML = r.length ? '<table class="tbl"><thead><tr><th>#</th><th>Problem</th><th>Score</th><th>Area</th><th>Open since</th><th>Lab</th><th>Announced</th><th>Result</th><th>Status</th></tr></thead><tbody>' +
      r.map(function (p, i) {
        return '<tr data-open="' + esc(p.id) + '" tabindex="0"><td class="n">' + String(i + 1).padStart(2, '0') + '</td><td class="pn"><span class="sw" style="--c:' + cols[i] + '"></span>' + esc(p.name) + (p.millennium ? '<span class="tbl-mil' + (p.millennium.level === 'full' ? '' : ' part') + '" title="' + esc(p.millennium.label) + '">★ ' + (p.millennium.level === 'full' ? 'Millennium' : 'Millennium, partial') + '</span>' : '') + '</td>' +
          '<td data-l="Score" class="sc">' + (p.score != null ? fmtS(p.score) : '–') + '</td><td data-l="Area">' + esc(p.field) + '</td><td data-l="Open since">' + (p.posed_year || '–') + '</td><td data-l="Lab" class="tl">' + labsOf(p).map(function (l) { return LABS.mark(l, 'tl-mark') + esc(l); }).join(p.contested ? ' <em>vs</em> ' : ' &amp; ') + '</td><td data-l="Announced">' + eu(p.announced) + '</td>' +
          '<td data-l="Result">' + esc(RESULT[p.result_type] || '–') + '</td><td>' + stamp(p.status) + '</td></tr>';
      }).join('') + '</tbody></table>' : '';
  }

  /* ---------- editorial chart: years open vs. date ---------- */
  function glyph(st, x, y, r, c) {
    var s = ST[st] || ST.claimed;
    if (s.step === 0) return '<path d="M' + (x - r) + ',' + (y - r) + 'L' + (x + r) + ',' + (y + r) + 'M' + (x + r) + ',' + (y - r) + 'L' + (x - r) + ',' + (y + r) + '" stroke="' + c + '" stroke-width="2.2" fill="none"/>';
    if (s.id === 'formalized' || s.id === 'accepted') return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '" stroke="' + c + '" stroke-width="1.5"/>';
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#f4efe6" stroke="' + c + '" stroke-width="2"/>' + (s.id === 'under_review' ? '<circle cx="' + x + '" cy="' + y + '" r="' + (r * 0.38) + '" fill="' + c + '"/>' : '');
  }
  function renderRace() {
    var W = 1200, H = 620, L = 64, R = 24, T = 30, B = 46, STRIP = 54, PB = H - B - STRIP, out = [];
    var recent = state.range === '90d', now = Date.parse(TODAY);
    var withAge = state.all.filter(function (p) { return p.announced && age(p); });
    var dates = []; state.all.forEach(function (p) { claimsOf(p).forEach(function (c) { if (c.announced) dates.push(c.announced); }); }); dates.sort();
    var d0 = new Date(Date.parse(dates[0] || TODAY) - 20 * 864e5);
    var t0 = recent ? now - 90 * 864e5 : Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth(), 1), t1 = now + (recent ? 8 : 20) * 864e5;
    var allBtn = document.querySelector('[data-range="all"]'); if (allBtn && dates[0]) allBtn.textContent = 'Since ' + MON[+dates[0].slice(5, 7) - 1] + ' ' + dates[0].slice(0, 4);
    var X = function (d) { return L + (Date.parse(d) - t0) / (t1 - t0) * (W - L - R); };
    var ages = withAge.map(age), lo = Math.max(1, Math.min.apply(null, ages.concat([100])) * 0.72), hi = Math.max.apply(null, ages.concat([10])) * 1.4;
    var yMin = Math.log10(lo), yMax = Math.log10(hi), Y = function (a) { return T + (1 - (Math.log10(Math.max(lo, Math.min(hi, a))) - yMin) / (yMax - yMin)) * (PB - T); };
    var cnt = {}; state.all.forEach(function (p) { claimsOf(p).forEach(function (c) { cnt[c.org] = (cnt[c.org] || 0) + 1; }); });
    var labs = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; });
    [2, 5, 10, 20, 30, 50, 75, 100, 150, 200, 300, 500].filter(function (v) { return v >= lo && v <= hi; }).forEach(function (v) { var y = Y(v); out.push('<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '" stroke="#d9d0c2"/><text x="' + (L - 10) + '" y="' + (y + 5) + '" text-anchor="end" font-size="14" fill="#6e665d">' + v + '</text>'); });
    out.push('<text x="' + L + '" y="' + (T - 12) + '" font-size="14" font-style="italic" fill="#6e665d">years the problem was open (log scale)</text>');
    out.push('<line x1="' + L + '" x2="' + (W - R) + '" y1="' + (PB + 8) + '" y2="' + (PB + 8) + '" stroke="#1d1b19" stroke-width=".6"/><text x="' + (L + 4) + '" y="' + (PB + 24) + '" font-size="12.5" font-style="italic" fill="#6e665d">no fixed start year</text>');
    var ticks = [];
    if (recent) { for (var d = t0 + ((8 - new Date(t0).getUTCDay()) % 7) * 864e5; d <= t1; d += 14 * 864e5) ticks.push(d); }
    else for (var m = 0; Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth() + m, 1) <= t1; m++) ticks.push(Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth() + m, 1));
    ticks.forEach(function (tk, i) {
      var dt = new Date(tk), x = X(dt.toISOString().slice(0, 10)), jan = dt.getUTCMonth() === 0 && dt.getUTCDate() === 1;
      out.push('<line x1="' + x + '" x2="' + x + '" y1="' + (H - B) + '" y2="' + (H - B + (jan ? 14 : 6)) + '" stroke="#1d1b19"/>');
      out.push('<text x="' + x + '" y="' + (H - B + 28) + '" text-anchor="middle" font-size="14"' + (jan ? ' font-weight="700"' : '') + '>' + (recent ? dt.getUTCDate() + ' ' + MON[dt.getUTCMonth()] : (jan || i === 0 ? MON[dt.getUTCMonth()] + ' ' + dt.getUTCFullYear() : MON[dt.getUTCMonth()])) + '</text>');
    });
    out.push('<line x1="' + L + '" x2="' + (W - R) + '" y1="' + (H - B) + '" y2="' + (H - B) + '" stroke="#1d1b19" stroke-width="1.4"/>');
    var tx = X(TODAY); out.push('<line x1="' + tx + '" x2="' + tx + '" y1="' + T + '" y2="' + (H - B) + '" stroke="#a3161c" stroke-dasharray="2 4"/><text x="' + (tx - 6) + '" y="' + (T + 12) + '" text-anchor="end" font-size="13" font-style="italic" fill="#a3161c">today</text>');
    // one dot per claim; problems without a start year sit in the strip, spread a little so they don't pile up
    var links = [], dots = [], marks = [], cand = [];
    state.all.filter(function (p) { return p.announced; }).sort(function (a, b) { return b.fame - a.fame; }).forEach(function (p, k) {
      var a = age(p), y = a ? Y(a) : PB + 34 + ((hash(p.id) % 3) - 1) * 6, r = p.fame === 1 ? 8 : p.fame === 2 ? 6 : 4.5;
      var cs = claimsOf(p).filter(function (c) { return c.announced && X(c.announced) >= L; });
      if (!cs.length) return;
      var xs = cs.map(function (c) { return X(c.announced); });
      if (cs.length > 1) links.push('<line x1="' + Math.min.apply(null, xs).toFixed(1) + '" x2="' + Math.max.apply(null, xs).toFixed(1) + '" y1="' + y.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="#1d1b19" stroke-width="1.2"' + (p.contested ? ' stroke-dasharray="3 3"' : '') + '/>');
      cs.forEach(function (c, ci) {
        var x = xs[ci]; marks.push({ x: x, y: y, r: r });
        dots.push('<g class="dot" data-open="' + esc(p.id) + '" tabindex="0" role="button" aria-label="' + esc(p.name + ', ' + c.org) + '"><title>' + esc(p.name + (a ? ' · ' + a + ' years' : '') + ' · ' + c.org + ' · ' + nice(c.announced) + ' · ' + (ST[c.status] || ST.claimed).label) + '</title>' + glyph(c.status, +x.toFixed(1), +y.toFixed(1), r, labColor(c.org, labs)) + '</g>');
      });
      if (p.fame === 1 && a) cand.push({ x: Math.max.apply(null, xs), x0: Math.min.apply(null, xs), y: y, r: r, p: p });
    });
    out.push(links.join(''), dots.join(''));
    // direct labels: try spots around the dot, keep the first that hits no other label, dot or edge
    var boxes = [], hit = function (b) {
      if (b.x0 < L + 2 || b.x1 > W - R - 2 || b.y0 < T + 16 || b.y1 > PB) return true;
      for (var i = 0; i < boxes.length; i++) { var o = boxes[i]; if (b.x0 < o.x1 + 6 && b.x1 > o.x0 - 6 && b.y0 < o.y1 + 4 && b.y1 > o.y0 - 4) return true; }
      for (var j = 0; j < marks.length; j++) { var m = marks[j]; if (m.x + m.r + 3 > b.x0 && m.x - m.r - 3 < b.x1 && m.y + m.r + 3 > b.y0 && m.y - m.r - 3 < b.y1) return true; }
      return false;
    };
    // Millennium problems get their label first, so a neighbour at the same height cannot take their spot
    var milF = function (c) { return c.p.millennium && c.p.millennium.level === 'full' ? 1 : 0; };
    cand.sort(function (a, b) { return milF(b) - milF(a) || a.y - b.y; }).forEach(function (c) {
      var name = c.p.name, sub = age(c.p) + ' years · ' + lab(c.p) + ' · ' + (ST[c.p.status] || ST.claimed).label.toLowerCase();
      var w = Math.max(name.length * 8.4, sub.length * 6.5), h = 36, best = null;
      [0, -26, 26, -52, 52, -78, 78, -104, 104, -130, 130, -160, 160].some(function (dy) {
        return [[-1, 18], [1, 18], [-1, 6], [1, 6], [-1, 46], [1, 46], [-1, 90], [1, 90]].some(function (o) {
          var side = o[0], ax = side < 0 ? c.x0 - c.r - o[1] : c.x + c.r + o[1], ly = c.y + dy;
          var b = { x0: side < 0 ? ax - w : ax, x1: side < 0 ? ax : ax + w, y0: ly - 15, y1: ly + 21 };
          if (!hit(b)) { best = { b: b, side: side, ax: ax, ly: ly }; return true; }
          return false;
        });
      });
      if (!best) return;
      boxes.push(best.b);
      var an = best.side < 0 ? 'end' : 'start', ex = best.side < 0 ? c.x0 - c.r - 1 : c.x + c.r + 1;
      if (Math.abs(best.ly - c.y) > 2 || Math.abs(best.ax - ex) > 22) out.push('<polyline points="' + ex.toFixed(1) + ',' + c.y.toFixed(1) + ' ' + (best.ax - best.side * 4).toFixed(1) + ',' + best.ly.toFixed(1) + ' ' + best.ax.toFixed(1) + ',' + best.ly.toFixed(1) + '" fill="none" stroke="#1d1b19" stroke-width=".8"/>');
      out.push('<text x="' + best.ax.toFixed(1) + '" y="' + (best.ly + 3).toFixed(1) + '" text-anchor="' + an + '" font-size="15" font-weight="700" paint-order="stroke" stroke="#f4efe6" stroke-width="4">' + esc(name) + '</text>');
      out.push('<text x="' + best.ax.toFixed(1) + '" y="' + (best.ly + 19).toFixed(1) + '" text-anchor="' + an + '" font-size="13" font-style="italic" fill="#6e665d" paint-order="stroke" stroke="#f4efe6" stroke-width="4">' + esc(sub) + '</text>');
    });
    var svg = $('#raceSvg'); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.innerHTML = out.join('');
    var sc = svg.parentNode; sc.scrollLeft = sc.scrollWidth;
    // legend + lab table
    var g = function (st) { return '<svg viewBox="-8 -8 16 16">' + glyph(st, 0, 0, 5.5, '#1d1b19') + '</svg>'; };
    $('#legend').innerHTML = labs.map(function (l) { return '<span><b style="width:11px;height:11px;border-radius:50%;background:' + labColor(l, labs) + ';display:inline-block"></b>' + esc(l) + '</span>'; }).join('') +
      '<span class="sep"></span><span>' + g('accepted') + 'checked</span><span>' + g('under_review') + 'under review</span><span>' + g('claimed') + 'claimed</span><span>' + g('disputed') + 'disputed</span>' +
      '<span><svg viewBox="0 0 22 16"><line x1="1" x2="21" y1="8" y2="8" stroke="#1d1b19" stroke-width="1.4" stroke-dasharray="3 3"/></svg>rival claims</span>';
    var cols = [['accepted'], ['formalized'], ['under_review'], ['claimed'], ['disputed', 'withdrawn']];
    $('#labTbl').innerHTML = '<thead><tr><th>Lab</th><th>Claims</th><th>Accepted</th><th class="hide-s">Machine-checked</th><th class="hide-s">Under review</th><th>Claimed</th><th>Disputed</th></tr></thead><tbody>' +
      labs.map(function (l) {
        var mine = []; state.all.forEach(function (p) { claimsOf(p).forEach(function (c) { if (c.org === l) mine.push(c); }); });
        return '<tr><td><b style="background:' + labColor(l, labs) + '"></b>' + esc(l) + '</td><td>' + mine.length + '</td>' + cols.map(function (c, i) {
          return '<td' + (i === 1 || i === 2 ? ' class="hide-s"' : '') + '>' + (mine.filter(function (x) { return c.indexOf(x.status) >= 0; }).length || '–') + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody>';
  }

  /* ---------- modal ---------- */
  function linkBtns(links) {
    return ['paper', 'lean', 'repo', 'announcement'].filter(function (k) { return links && links[k]; }).map(function (k) { return '<a class="btn" target="_blank" rel="noopener" href="' + esc(links[k]) + '">' + k[0].toUpperCase() + k.slice(1) + ' ↗</a>'; }).join('');
  }
  function claimHtml(c) {
    var b = linkBtns(c.links);
    var lc = c.org === 'OpenAI' ? '#e8e2d6' : (LAB_COL[c.org] || '#8a7f72'); // OpenAI's ink colour vanishes on the dark modal
    return '<li style="--c:' + lc + '"><div class="cl-head"><b>' + esc(c.org) + '</b><time>' + eu(c.announced) + '</time>' + stamp(c.status) + '</div>' +
      (c.system || c.humans ? '<p class="cl-who">' + esc([c.system, c.humans].filter(Boolean).join(' · ')) + '</p>' : '') +
      (c.verification ? '<p>' + esc(c.verification) + '</p>' : '') + (c.caveats ? '<p class="cl-cav">' + esc(c.caveats) + '</p>' : '') +
      (b ? '<div class="btns">' + b + '</div>' : '') + '</li>';
  }
  var lastFocus = null;
  function open(id, push) {
    var p = state.all.filter(function (x) { return x.id === id; })[0]; if (!p) return;
    var s = ST[p.status] || ST.claimed, a = age(p), links = p.links || {};
    var fact = function (k, v) { return v ? '<div><span>' + k + '</span>' + v + '</div>' : ''; };
    var lk = ['paper', 'lean', 'repo', 'announcement'].filter(function (k) { return links[k]; });
    var cs = claimsOf(p).slice().sort(function (a, b) { return (a.announced || '').localeCompare(b.announced || ''); }), multi = cs.length > 1;
    // several claims: verification, caveats and links live with each claim; sources are pooled
    var seen = {}, srcs = (p.sources || []).concat.apply(p.sources || [], cs.map(function (c) { return c.sources || []; })).filter(function (x) { if (!x || !x.url || seen[x.url]) return false; seen[x.url] = 1; return true; });
    if (multi) lk = [];
    $('#mBody').innerHTML = '<div class="m-poster">' + poster(p, 'full') + '</div><div class="m-body">' +
      '<h4>How far it is checked</h4>' + (s.step ? '<div class="m-ladder" style="--c:' + s.hex + '">' + STATUS.slice(0, 4).map(function (x) { return '<div class="' + (x.step <= s.step ? 'on' : '') + '">' + x.label + '</div>'; }).join('') + '</div>' : '<span class="m-off" style="--c:' + s.hex + '">' + s.label + '</span>') +
      '<p style="margin-top:12px">' + esc(multi ? s.d : (p.verification || s.d)) + '</p>' +
      (p.score != null ? '<h4>Importance score</h4><div class="m-score">' + scoreHtml(p) + '<p>' + esc(p.score_note || '') + ' Scored as if the result is correct; the status above says how far it is checked. <a href="index.html#score">How we score</a></p></div>' : '') +
      '<h4>In plain words</h4><p>' + esc(p.statement_plain) + '</p>' +
      (cs.length > 1 ? '<h4>' + (p.contested ? 'Rival claims' : 'Who claims it') + '</h4><ol class="claims">' + cs.map(claimHtml).join('') + '</ol>' : '') +
      '<div class="facts">' + (cs.length > 1 ? '' : fact('Solved by', esc(lab(p)) + (p.ai && p.ai.system ? ' · ' + esc(p.ai.system) : '')) + fact('People', esc(p.ai && p.ai.humans)) + fact('Announced', eu(p.announced))) +
        fact('Result', esc(RESULT[p.result_type])) + fact('Open for', a ? a + ' years' : '') + fact('Posed by', esc(p.posed_by)) + fact('Prize', esc(p.prize)) + '</div>' +
      '<h4>Why it matters</h4><p>' + esc(p.why_it_matters) + '</p>' + (p.caveats && !multi ? '<h4>Caveats</h4><p>' + esc(p.caveats) + '</p>' : '') +
      (lk.length ? '<h4>Links</h4><div class="btns">' + lk.map(function (k) { return '<a class="btn" target="_blank" rel="noopener" href="' + esc(links[k]) + '">' + k[0].toUpperCase() + k.slice(1) + ' ↗</a>'; }).join('') + '</div>' : '') +
      '<h4>Sources</h4>' + (srcs.length ? '<ul class="src">' + srcs.map(function (x) { return '<li><a target="_blank" rel="noopener" href="' + esc(x.url) + '">' + esc(x.title) + '</a><br><span>' + esc(x.publisher) + ' · ' + eu(x.date) + '</span></li>'; }).join('') + '</ul>' : '<p>Sources follow with the research.</p>') +
      '</div>';
    lastFocus = document.activeElement;
    $('#modal').hidden = false; $('#scrim').hidden = false; document.body.style.overflow = 'hidden'; $('#modal').scrollTop = 0; $('#mClose').focus();
    if (push !== false) history.replaceState(null, '', '#p=' + encodeURIComponent(id));
  }
  function close() {
    $('#modal').hidden = true; $('#scrim').hidden = true; document.body.style.overflow = '';
    if (location.hash.indexOf('#p=') === 0) history.replaceState(null, '', location.pathname + location.search);
    if (lastFocus) lastFocus.focus();
  }
  function openFromHash() { var m = location.hash.match(/^#p=(.+)$/); if (m) open(decodeURIComponent(m[1]), false); }

  /* ---------- events ---------- */
  function resetBoard() { state.limit = STEP; renderBoard(); }
  document.addEventListener('click', function (e) {
    if (e.target.closest('.m-body a[href*="#"]') && !$('#modal').hidden) { close(); return; }
    var o = e.target.closest('[data-open]'); if (o && !o.closest('.m-poster')) { open(o.getAttribute('data-open')); return; }
    var c = e.target.closest('[data-field]'); if (c) { state.field = c.getAttribute('data-field'); renderChips(); resetBoard(); return; }
    var rg = e.target.closest('[data-range]'); if (rg) { state.range = rg.getAttribute('data-range'); document.querySelectorAll('[data-range]').forEach(function (b) { b.classList.toggle('on', b === rg); }); renderRace(); return; }
    var v = e.target.closest('[data-view]'); if (v) { state.view = v.getAttribute('data-view'); document.querySelectorAll('[data-view]').forEach(function (b) { b.classList.toggle('on', b === v); }); renderBoard(); return; }
    var w = e.target.closest('[data-wall]'); if (w) { var t = has(w.getAttribute('data-target') || 'wall'); if (t) t.scrollBy({ left: +w.getAttribute('data-wall') * Math.max(300, t.clientWidth * 0.8), behavior: 'smooth' }); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !$('#modal').hidden) close();
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('tr[data-open], g[data-open]')) { e.preventDefault(); open(e.target.getAttribute('data-open')); }
  });
  $('#mClose').addEventListener('click', close);
  $('#scrim').addEventListener('click', close);
  if (has('q')) {
    has('q').addEventListener('input', function (e) { state.q = e.target.value.trim(); resetBoard(); });
    has('fLab').addEventListener('change', function (e) { state.lab = e.target.value; resetBoard(); });
    has('fStatus').addEventListener('change', function (e) { state.status = e.target.value; resetBoard(); });
    has('fSort').addEventListener('change', function (e) { state.sort = e.target.value; resetBoard(); });
    has('moreBoard').addEventListener('click', function () { state.limit += STEP; renderBoard(); });
  }
  if (has('moreNews')) has('moreNews').addEventListener('click', function () { state.allNews = !state.allNews; renderNews(); });

  /* nav progress + active link */
  var links = document.querySelectorAll('.nav-links a');
  window.addEventListener('scroll', function () {
    var h = document.documentElement; $('#progress').style.width = (h.scrollTop / (h.scrollHeight - h.clientHeight) * 100) + '%';
    var cur = ''; document.querySelectorAll('main section[id]').forEach(function (s) { if (s.getBoundingClientRect().top < 120) cur = s.id; });
    links.forEach(function (a) { if (a.getAttribute('href').charAt(0) === '#') a.classList.toggle('on', a.getAttribute('href') === '#' + cur); });
  }, { passive: true });
})();
