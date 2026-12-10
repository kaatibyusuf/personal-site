/* memory games: mastermind, n-back, kakuro, tangram */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var TEST = !!window.BRAIN_TEST, hooks = {};
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function btn(text, label) { var b = el('button', '', text); b.type = 'button'; if (label) b.setAttribute('aria-label', label); return b; }
  function clock(ms) { var s = Math.round(ms / 1000); return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60); }

  /* ================= mastermind ================= */
  if ($('mm')) (function () {
    var LV = [['easy', 4, 4, 10], ['medium', 6, 4, 10], ['hard', 6, 5, 12]], li = 1;
    var sv = parseInt(read('mmlv'), 10); if (sv >= 0 && sv < 3) li = sv;
    var COL = ['#C4553F', '#2B6CB0', '#2E9E5B', '#E0AE1C', '#8A6FB3', '#E8782A'], SYM = ['●', '▲', '■', '◆', '★', '✚'];
    var board = $('mm'), pal = $('mmpal'), say = $('mmsay'), lvl = $('mmlevel');
    var code, rows, cur, row, over;

    function peg(ci, cls) { var p = el('span', 'mp' + (cls ? ' ' + cls : '')); if (ci > -1) { p.style.background = COL[ci]; p.textContent = SYM[ci]; } return p; }
    function score(g, c) {
      var b = 0, w = 0, i, ca = {}, ga = {};
      for (i = 0; i < c.length; i++) { if (g[i] === c[i]) b++; else { ca[c[i]] = (ca[c[i]] || 0) + 1; ga[g[i]] = (ga[g[i]] || 0) + 1; } }
      for (var k in ga) if (ca[k]) w += Math.min(ga[k], ca[k]);
      return [b, w];
    }
    function draw() {
      var L = LV[li]; board.innerHTML = '';
      for (var r = 0; r < L[3]; r++) {
        var line = el('div', 'mr' + (r === row && !over ? ' on' : '')), g = r < rows.length ? rows[r].g : (r === row ? cur : []), k;
        var slots = el('div', 'ms');
        for (k = 0; k < L[2]; k++) {
          (function (k2) {
            var b = el('button', 'mslot'); b.type = 'button';
            var v = g[k2] != null ? g[k2] : -1;
            if (v > -1) { b.style.background = COL[v]; b.textContent = SYM[v]; b.setAttribute('aria-label', 'Colour ' + SYM[v]); } else b.setAttribute('aria-label', 'Empty');
            if (r === row && !over) b.addEventListener('click', function () { if (cur[k2] != null) { cur[k2] = null; draw(); } });
            else b.disabled = true;
            slots.appendChild(b);
          })(k);
        }
        line.appendChild(slots);
        var fb = el('div', 'mf');
        if (r < rows.length) { var s = rows[r].s, n; for (n = 0; n < s[0]; n++) fb.appendChild(el('i', 'fb k')); for (n = 0; n < s[1]; n++) fb.appendChild(el('i', 'fb w')); }
        line.appendChild(fb); board.appendChild(line);
      }
    }
    function fillNext(ci) {
      if (over) return;
      for (var k = 0; k < LV[li][2]; k++) if (cur[k] == null) { cur[k] = ci; draw(); return; }
    }
    function check() {
      if (over) return;
      var L = LV[li], k; for (k = 0; k < L[2]; k++) if (cur[k] == null) { say.textContent = 'fill every slot first'; return; }
      var s = score(cur, code); rows.push({ g: cur.slice(), s: s }); row++;
      if (s[0] === L[2]) { over = true; say.textContent = 'cracked in ' + rows.length + (rows.length === 1 ? ' try' : ' tries'); }
      else if (rows.length === L[3]) { over = true; say.textContent = 'out of tries. the code is below'; }
      else say.textContent = s[0] + ' in the right place, ' + s[1] + ' right colour in the wrong place';
      cur = []; for (k = 0; k < L[2]; k++) cur.push(null);
      draw(); if (over) reveal();
    }
    function reveal() { var d = el('div', 'mr code'), sl = el('div', 'ms'); code.forEach(function (c) { var p = peg(c, 'big'); sl.appendChild(p); }); d.appendChild(sl); board.appendChild(d); }
    function start() {
      var L = LV[li]; code = []; for (var k = 0; k < L[2]; k++) code.push(Math.floor(Math.random() * L[1]));
      rows = []; row = 0; over = false; cur = []; for (k = 0; k < L[2]; k++) cur.push(null);
      pal.innerHTML = '';
      for (k = 0; k < L[1]; k++) (function (c) { var b = el('button', 'pc'); b.type = 'button'; b.style.background = COL[c]; b.textContent = SYM[c]; b.setAttribute('aria-label', 'Colour ' + SYM[c]); b.addEventListener('click', function () { fillNext(c); }); pal.appendChild(b); })(k);
      say.textContent = 'crack the ' + L[2] + '-peg code in ' + L[3] + ' tries'; lvl.textContent = 'level: ' + L[0]; draw();
    }
    $('mmcheck').addEventListener('click', check);
    $('mmclear').addEventListener('click', function () { if (over) return; for (var k = 0; k < cur.length; k++) cur[k] = null; draw(); });
    $('mmnew').addEventListener('click', start);
    lvl.addEventListener('click', function () { li = (li + 1) % 3; store('mmlv', li); start(); });
    start();
    if (TEST) hooks.mm = { code: function () { return code.slice(); }, fill: fillNext, check: check };
  })();

  /* ================= n-back ================= */
  if ($('nbgrid')) (function () {
    var grid = $('nbgrid'), say = $('nbsay'), bP = $('nbpos'), bL = $('nblet'), go = $('nbgo'), nl = $('nbn'), snd = $('nbsnd'), out = $('nbout');
    var LET = ['C', 'H', 'K', 'L', 'Q', 'R', 'S', 'T'], cells = [], n = 2, sound = true, running = false, seq, i, resp, st, timers = [], SHOW = 700, STEP = 2600;
    var sv = parseInt(read('nbn'), 10); if (sv >= 1 && sv <= 5) n = sv;
    var canSpeak = 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';
    if (!canSpeak || read('nbsnd') === '0') sound = false;
    for (var q = 0; q < 9; q++) { var c = el('div', 'nbc'); grid.appendChild(c); cells.push(c); }

    function label() { nl.textContent = n + '-back'; snd.textContent = 'letters: ' + (sound ? 'spoken' : 'shown'); snd.hidden = !canSpeak; }
    function gen(T) {
      var s = { p: [], l: [] }, k;
      for (k = 0; k < T; k++) {
        ['p', 'l'].forEach(function (ch) {
          var max = ch === 'p' ? 9 : LET.length, v;
          if (k >= n && Math.random() < 0.3) v = s[ch][k - n];
          else { do { v = Math.floor(Math.random() * max); } while (k >= n && v === s[ch][k - n]); }
          s[ch].push(v);
        });
      }
      return s;
    }
    function later(f, ms) { timers.push(setTimeout(f, ms)); }
    function clear() { timers.forEach(clearTimeout); timers = []; cells.forEach(function (c) { c.className = 'nbc'; c.textContent = ''; }); }
    function flash(b, ok) { b.classList.remove('good', 'bad'); void b.offsetWidth; b.classList.add(ok ? 'good' : 'bad'); setTimeout(function () { b.classList.remove('good', 'bad', 'held'); }, 450); }
    function tally(ch, k) {
      var m = k >= n && seq[ch][k] === seq[ch][k - n], pressed = resp[ch], t = st[ch];
      if (k < n) return;
      if (m && pressed) t.hit++; else if (m) t.miss++; else if (pressed) t.fa++; else t.cr++;
      if (m || pressed) flash(ch === 'p' ? bP : bL, m === pressed);
    }
    function step() {
      if (i >= 0) { tally('p', i); tally('l', i); }
      i++;
      if (i >= seq.p.length) return finish();
      resp = { p: false, l: false }; bP.classList.remove('held'); bL.classList.remove('held');
      var cellEl = cells[seq.p[i]]; cellEl.classList.add('lit');
      if (sound) { try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(LET[seq.l[i]]); u.rate = 0.9; speechSynthesis.speak(u); } catch (e) {} }
      else cellEl.textContent = LET[seq.l[i]];
      say.textContent = 'round ' + (i + 1) + ' of ' + seq.p.length;
      later(function () { cellEl.classList.remove('lit'); cellEl.textContent = ''; }, SHOW);
      later(step, STEP);
    }
    function pct(t) { var m = t.hit + t.miss; return m ? Math.round(100 * t.hit / m) : 100; }
    function finish() {
      running = false; go.textContent = 'start'; clear();
      var p = st.p, l = st.l, good = pct(p) >= 80 && pct(l) >= 80 && p.fa + l.fa <= 3;
      say.textContent = 'done';
      out.textContent = 'positions: caught ' + p.hit + ' of ' + (p.hit + p.miss) + ', ' + p.fa + ' false alarms. letters: caught ' + l.hit + ' of ' + (l.hit + l.miss) + ', ' + l.fa + ' false alarms.' + (good ? ' Clean run. Try ' + Math.min(5, n + 1) + '-back.' : '');
    }
    function stop() { running = false; clear(); try { speechSynthesis.cancel(); } catch (e) {} go.textContent = 'start'; say.textContent = 'stopped'; }
    function start() {
      clear(); out.textContent = ''; seq = gen(20 + n); i = -1; running = true; go.textContent = 'stop';
      st = { p: { hit: 0, miss: 0, fa: 0, cr: 0 }, l: { hit: 0, miss: 0, fa: 0, cr: 0 } };
      say.textContent = 'get ready'; later(step, 900);
    }
    function press(ch) { if (!running || i < 0 || resp[ch]) return; resp[ch] = true; (ch === 'p' ? bP : bL).classList.add('held'); }
    bP.addEventListener('click', function () { press('p'); });
    bL.addEventListener('click', function () { press('l'); });
    go.addEventListener('click', function () { running ? stop() : start(); });
    $('nbless').addEventListener('click', function () { if (running) return; n = Math.max(1, n - 1); store('nbn', n); label(); });
    $('nbmore').addEventListener('click', function () { if (running) return; n = Math.min(5, n + 1); store('nbn', n); label(); });
    snd.addEventListener('click', function () { if (running) return; sound = !sound; store('nbsnd', sound ? 1 : 0); label(); });
    document.addEventListener('keydown', function (e) {
      if (!running || e.target.tagName === 'INPUT') return;
      if (e.key === 'a' || e.key === 'A') press('p'); else if (e.key === 'l' || e.key === 'L') press('l');
    });
    label();
    if (TEST) hooks.nb = { i: function () { return i; }, seq: function () { return seq; }, state: function () { return st; }, n: function () { return n; } };
  })();

  /* ================= kakuro ================= */
  if ($('kk')) (function () {
    var LV = [['easy', 4], ['medium', 5], ['hard', 6]], li = 0;
    var sv = parseInt(read('kklv'), 10); if (sv >= 0 && sv < 3) li = sv;
    var BANK = window.KAKURO_BANK || {}, lastPick = -1;
    var box = $('kk'), say = $('kksay'), lvl = $('kklevel');
    var P, vals, sel, done, t0, hints, cellEls;

    function gen(n) {
      var N = n + 1, best = null, bestCount = 99, t = Date.now(), attempt;
      for (attempt = 0; attempt < 6000; attempt++) {
        if (attempt > 40 && Date.now() - t > 450) break;
        var W = [], r, c, i;
        for (r = 0; r < N; r++) { W.push([]); for (c = 0; c < N; c++) W[r].push(r > 0 && c > 0); }
        var k = Math.round(n * n * (0.25 + Math.random() * 0.2));
        for (i = 0; i < k; i++) W[1 + Math.floor(Math.random() * n)][1 + Math.floor(Math.random() * n)] = false;
        var changed = true;
        while (changed) {
          changed = false;
          for (r = 1; r < N; r++) for (c = 1; c < N; c++) if (W[r][c]) {
            var h = 1, cc = c - 1, v = 1, rr = r - 1;
            while (cc > 0 && W[r][cc]) { h++; cc--; } cc = c + 1; while (cc < N && W[r][cc]) { h++; cc++; }
            while (rr > 0 && W[rr][c]) { v++; rr--; } rr = r + 1; while (rr < N && W[rr][c]) { v++; rr++; }
            if (h < 2 || v < 2) { W[r][c] = false; changed = true; }
          }
        }
        var lay = '', whites = 0;
        for (r = 1; r < N; r++) for (c = 1; c < N; c++) { lay += W[r][c] ? '.' : '#'; if (W[r][c]) whites++; }
        if (whites < Math.round(n * n * (n === 4 ? 0.6 : 0.55))) continue;
        var edge = true; [1, n].forEach(function (e) { var rw = 0, cl = 0; for (var q = 1; q < N; q++) { if (W[e][q]) rw++; if (W[q][e]) cl++; } if (rw < 2 || cl < 2) edge = false; });
        if (!edge) continue;
        var puz = build(lay, null, n);
        var val = puz.cells.map(function () { return 0; });
        if (!fillDigits(puz, val, 0)) continue;
        puz.sol = val; sums(puz);
        var cnt = countSol(puz, 3);
        if (cnt < bestCount) { bestCount = cnt; best = puz; if (cnt === 1) break; }
      }
      return best;
    }
    /* layout string of '.' and '#', plus optional digit string, to puzzle */
    function build(lay, digits, n) {
      var N = n + 1, W = [], r, c, i = 0, cells = [], idx = {}, runs = [];
      for (r = 0; r < N; r++) { W.push([]); for (c = 0; c < N; c++) W[r].push(false); }
      for (r = 1; r < N; r++) for (c = 1; c < N; c++) { W[r][c] = lay[(r - 1) * n + (c - 1)] === '.'; if (W[r][c]) { idx[r * N + c] = cells.length; cells.push({ r: r, c: c, runs: [] }); } }
      for (r = 1; r < N; r++) { c = 1; while (c < N) { if (W[r][c]) { var a = []; var c0 = c; while (c < N && W[r][c]) { a.push(idx[r * N + c]); c++; } if (a.length > 1) runs.push({ cells: a, r: r, c: c0 - 1, h: true }); } else c++; } }
      for (c = 1; c < N; c++) { r = 1; while (r < N) { if (W[r][c]) { var b = []; var r0 = r; while (r < N && W[r][c]) { b.push(idx[r * N + c]); r++; } if (b.length > 1) runs.push({ cells: b, r: r0 - 1, c: c, h: false }); } else r++; } }
      runs.forEach(function (rn, ri) { rn.cells.forEach(function (ci) { cells[ci].runs.push(ri); }); });
      var p = { n: n, N: N, W: W, cells: cells, runs: runs, idx: idx };
      if (digits) { p.sol = cells.map(function (cl) { return +digits[(cl.r - 1) * n + (cl.c - 1)]; }); sums(p); }
      return p;
    }
    function sums(p) { p.runs.forEach(function (rn) { rn.sum = 0; rn.cells.forEach(function (ci) { rn.sum += p.sol[ci]; }); }); }
    function fillDigits(p, val, k) {
      if (k === p.cells.length) return true;
      var ds = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (d) { var w = (d <= 2 || d >= 8) ? 0.2 : (d === 3 || d === 7) ? 0.6 : 1; return [Math.random() * w, d]; }).sort(function (a, b) { return a[0] - b[0]; });
      for (var q = 0; q < 9; q++) {
        var d = ds[q][1], ok = true;
        for (var t = 0; t < p.cells[k].runs.length && ok; t++) { var rn = p.runs[p.cells[k].runs[t]]; for (var u = 0; u < rn.cells.length; u++) if (rn.cells[u] < k && val[rn.cells[u]] === d) { ok = false; break; } }
        if (ok) { val[k] = d; if (fillDigits(p, val, k + 1)) return true; val[k] = 0; }
      }
      return false;
    }
    function countSol(p, lim) {
      var g = p.cells.map(function () { return 0; }), nodes = 0;
      function go(k) {
        if (++nodes > 20000) return lim;
        if (k === p.cells.length) return 1;
        var tot = 0;
        for (var d = 1; d <= 9; d++) {
          var ok = true;
          for (var t = 0; t < p.cells[k].runs.length && ok; t++) {
            var rn = p.runs[p.cells[k].runs[t]], s = d, rem = 0, used = false;
            for (var u = 0; u < rn.cells.length; u++) { var ci = rn.cells[u]; if (ci < k) { s += g[ci]; if (g[ci] === d) used = true; } else if (ci > k) rem++; }
            if (used || s + rem > rn.sum || s + rem * 9 < rn.sum || (rem === 0 && s !== rn.sum)) ok = false;
          }
          if (ok) { g[k] = d; tot += go(k + 1); g[k] = 0; if (tot >= lim) return tot; }
        }
        return tot;
      }
      return go(0);
    }
    function pickPuzzle() {
      var n = LV[li][1], b = BANK[n];
      if (b && b.length) {
        var k; do { k = Math.floor(Math.random() * b.length); } while (b.length > 1 && k === lastPick); lastPick = k;
        var m = n * n; return build(b[k].slice(0, m), b[k].slice(m), n);
      }
      return gen(n);
    }
    function runState(rn) {
      var seen = {}, dup = false, full = true, s = 0;
      rn.cells.forEach(function (ci) { var v = vals[ci]; if (!v) { full = false; return; } if (seen[v]) dup = true; seen[v] = 1; s += v; });
      var partial = 0; rn.cells.forEach(function (ci) { partial += vals[ci]; });
      return { dup: dup, over: partial > rn.sum, wrong: full && partial !== rn.sum, full: full };
    }
    function paint() {
      var bad = {}, solved = true;
      P.runs.forEach(function (rn) { var s = runState(rn); if (!s.full || s.dup || s.wrong) solved = false; if (s.dup || s.over || s.wrong) rn.cells.forEach(function (ci) { bad[ci] = 1; }); });
      P.cells.forEach(function (cl, k) {
        var e = cellEls[k]; e.textContent = vals[k] || '';
        e.className = 'kw' + (k === sel ? ' sl' : '') + (bad[k] ? ' bd' : '');
      });
      if (solved && !done) { done = true; say.textContent = 'solved in ' + clock(Date.now() - t0) + (hints ? ' with ' + hints + (hints === 1 ? ' hint' : ' hints') : ''); }
    }
    function put(v) { if (sel < 0 || done) return; vals[sel] = v; paint(); }
    function render() {
      box.innerHTML = ''; box.style.gridTemplateColumns = 'repeat(' + P.N + ', 1fr)'; box.style.maxWidth = (P.N * 54) + 'px'; cellEls = [];
      var r, c, k;
      for (r = 0; r < P.N; r++) for (c = 0; c < P.N; c++) {
        if (P.W[r][c]) {
          k = P.idx[r * P.N + c];
          (function (kk) { var b = el('button', 'kw'); b.type = 'button'; b.setAttribute('aria-label', 'Row ' + r + ' column ' + c); b.addEventListener('click', function () { sel = kk; paint(); }); box.appendChild(b); cellEls[kk] = b; })(k);
        } else {
          var d = el('div', 'kb'), right = null, down = null;
          P.runs.forEach(function (rn) { if (rn.h && rn.r === r && rn.c === c) right = rn.sum; if (!rn.h && rn.r === r && rn.c === c) down = rn.sum; });
          if (right != null || down != null) {
            if (right != null) d.appendChild(el('i', 'kr', right));
            if (down != null) d.appendChild(el('i', 'kd', down));
          } else d.classList.add('solid');
          box.appendChild(d);
        }
      }
    }
    function start() {
      done = false; sel = -1; hints = 0; say.textContent = 'one moment'; lvl.textContent = 'level: ' + LV[li][0];
      setTimeout(function () {
        P = pickPuzzle(); vals = P.cells.map(function () { return 0; }); render(); t0 = Date.now();
        say.textContent = 'fill each run so it adds up to its clue, with no repeats'; paint();
        if (TEST) hooks.kk = { sol: P.sol.slice(), setSel: function (k) { sel = k; }, put: put, cells: P.cells.length, unique: countSol(P, 2) };
      }, 20);
    }
    var padEl = $('kkpad');
    for (var d = 1; d <= 10; d++) (function (v) { var b = btn(v === 10 ? '×' : v, v === 10 ? 'Erase' : 'Number ' + v); b.addEventListener('click', function () { put(v === 10 ? 0 : v); }); padEl.appendChild(b); })(d);
    box.addEventListener('keydown', function (e) {
      if (sel < 0) return;
      if (/^[1-9]$/.test(e.key)) { put(+e.key); e.preventDefault(); }
      else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') { put(0); e.preventDefault(); }
      else if (/^Arrow/.test(e.key)) {
        var cl = P.cells[sel], dr = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0, dc = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        var r2 = cl.r + dr, c2 = cl.c + dc;
        while (r2 > 0 && c2 > 0 && r2 < P.N && c2 < P.N && !P.W[r2][c2]) { r2 += dr; c2 += dc; }
        if (r2 > 0 && c2 > 0 && r2 < P.N && c2 < P.N) { sel = P.idx[r2 * P.N + c2]; paint(); cellEls[sel].focus(); }
        e.preventDefault();
      }
    });
    $('kkhint').addEventListener('click', function () {
      if (done) return;
      var k = sel;
      if (k < 0 || vals[k] === P.sol[k]) { var open = []; P.cells.forEach(function (_, i) { if (vals[i] !== P.sol[i]) open.push(i); }); if (!open.length) return; k = open[Math.floor(Math.random() * open.length)]; sel = k; }
      vals[k] = P.sol[k]; hints++; paint();
    });
    $('kknew').addEventListener('click', start);
    lvl.addEventListener('click', function () { li = (li + 1) % 3; store('kklv', li); start(); });
    start();
  })();

  /* ================= tangram ================= */
  if ($('tg')) (function () {
    var svg = $('tg'), say = $('tgsay'), NS = 'http://www.w3.org/2000/svg', VW = 16, VH = 22, PX = 12;
    var DEF = {
      L1: [[0, 0], [4, 0], [2, 2]], L2: [[0, 0], [2, 2], [0, 4]], M: [[4, 4], [2, 4], [4, 2]],
      S: [[2, 2], [3, 3], [2, 4], [1, 3]], T1: [[3, 1], [3, 3], [2, 2]], T2: [[1, 3], [2, 4], [0, 4]], P: [[4, 0], [4, 2], [3, 3], [3, 1]]
    };
    var KEYS = Object.keys(DEF), COLS = { L1: '#0E6B4D', L2: '#3E9E8E', M: '#2B6CB0', S: '#D9A441', T1: '#C4553F', T2: '#E8782A', P: '#8A6FB3' };
    var sil, solution, verts, pieces, selected = null, startT = 0, solved = false, peek = false, silG, peekG, pieceG, moved = 0;

    function area(p) { var s = 0; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
    function ccw(p) { return area(p) < 0 ? p.slice().reverse() : p; }
    function cen(p) { var x = 0, y = 0; p.forEach(function (v) { x += v[0]; y += v[1]; }); return [x / p.length, y / p.length]; }
    function rotP(p, a, o) { var c = Math.cos(a), s = Math.sin(a); return p.map(function (v) { var x = v[0] - o[0], y = v[1] - o[1]; return [o[0] + x * c - y * s, o[1] + x * s + y * c]; }); }
    function movP(p, dx, dy) { return p.map(function (v) { return [v[0] + dx, v[1] + dy]; }); }
    function mirP(p) { return ccw(p.map(function (v) { return [-v[0], v[1]]; })); }
    function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
    function overlap(a, b) {
      var polys = [a, b];
      for (var k = 0; k < 2; k++) {
        var p = polys[k];
        for (var i = 0; i < p.length; i++) {
          var u = p[i], v = p[(i + 1) % p.length], nx = v[1] - u[1], ny = u[0] - v[0], l = Math.hypot(nx, ny); nx /= l; ny /= l;
          var mn1 = 1e9, mx1 = -1e9, mn2 = 1e9, mx2 = -1e9;
          a.forEach(function (w) { var d = w[0] * nx + w[1] * ny; mn1 = Math.min(mn1, d); mx1 = Math.max(mx1, d); });
          b.forEach(function (w) { var d = w[0] * nx + w[1] * ny; mn2 = Math.min(mn2, d); mx2 = Math.max(mx2, d); });
          if (mx1 <= mn2 + 1e-6 || mx2 <= mn1 + 1e-6) return false;
        }
      }
      return true;
    }
    function freeEdges(placed) {
      var out = [];
      placed.forEach(function (p, pi) {
        for (var i = 0; i < p.length; i++) {
          var A = p[i], B = p[(i + 1) % p.length], shared = false;
          placed.forEach(function (q, qi) { if (qi === pi) return; for (var j = 0; j < q.length; j++) { if (dist(q[j], B) < 1e-6 && dist(q[(j + 1) % q.length], A) < 1e-6) shared = true; } });
          if (!shared) out.push([A, B]);
        }
      });
      return out;
    }
    function assemble() {
      for (var tries = 0; tries < 400; tries++) {
        var order = shuffle(KEYS.slice()), placed = [ccw(DEF[order[0]])], names = [order[0]], ok = true;
        for (var k = 1; k < 7 && ok; k++) {
          var found = false;
          for (var a = 0; a < 300 && !found; a++) {
            var edges = freeEdges(placed), e = edges[Math.floor(Math.random() * edges.length)];
            var q = ccw(DEF[order[k]]); if (Math.random() < 0.5) q = mirP(q);
            var f = Math.floor(Math.random() * q.length), q0 = q[f], q1 = q[(f + 1) % q.length];
            if (Math.abs(dist(q0, q1) - dist(e[0], e[1])) > 1e-6) continue;
            var ang = Math.atan2(e[0][1] - e[1][1], e[0][0] - e[1][0]) - Math.atan2(q1[1] - q0[1], q1[0] - q0[0]);
            var np = rotP(q, ang, q0); np = movP(np, e[1][0] - np[f][0], e[1][1] - np[f][1]);
            var clash = false; for (var m = 0; m < placed.length; m++) if (overlap(np, placed[m])) { clash = true; break; }
            if (!clash) { placed.push(np); names.push(order[k]); found = true; }
          }
          if (!found) ok = false;
        }
        if (ok) {
          var xs = [], ys = []; placed.forEach(function (p) { p.forEach(function (v) { xs.push(v[0]); ys.push(v[1]); }); });
          var w = Math.max.apply(null, xs) - Math.min.apply(null, xs), h = Math.max.apply(null, ys) - Math.min.apply(null, ys);
          if (w <= 11 && h <= 11) return placed;
        }
      }
      return null;
    }
    function centre(placed) {
      var xs = [], ys = []; placed.forEach(function (p) { p.forEach(function (v) { xs.push(v[0]); ys.push(v[1]); }); });
      var dx = VW / 2 - (Math.max.apply(null, xs) + Math.min.apply(null, xs)) / 2, dy = 6.8 - (Math.max.apply(null, ys) + Math.min.apply(null, ys)) / 2;
      return placed.map(function (p) { return movP(p, dx, dy); });
    }
    function pts(p) { return p.map(function (v) { return v[0].toFixed(3) + ',' + v[1].toFixed(3); }).join(' '); }
    function absP(pc) {
      var sx = pc.flip ? -1 : 1, a = pc.rot * Math.PI / 4, c = Math.cos(a), s = Math.sin(a);
      return pc.local.map(function (v) { var x = v[0] * sx, y = v[1]; return [pc.x + x * c - y * s, pc.y + x * s + y * c]; });
    }
    function place(pc) { pc.g.setAttribute('transform', 'translate(' + pc.x.toFixed(3) + ' ' + pc.y.toFixed(3) + ') rotate(' + (pc.rot * 45) + ') scale(' + (pc.flip ? -1 : 1) + ' 1)'); }
    function snap(pc) {
      var best = null, bd = 0.5;
      absP(pc).forEach(function (v) { verts.forEach(function (t) { var d = dist(v, t); if (d < bd) { bd = d; best = [t[0] - v[0], t[1] - v[1]]; } }); });
      if (best) { pc.x += best[0]; pc.y += best[1]; }
      pc.x = Math.max(0.5, Math.min(VW - 0.5, pc.x)); pc.y = Math.max(0.5, Math.min(VH - 0.5, pc.y)); place(pc);
    }
    var cvT = document.createElement('canvas'), cvP = document.createElement('canvas'); cvT.width = cvP.width = VW * PX; cvT.height = cvP.height = VH * PX;
    function drawPoly(ctx, p) { ctx.beginPath(); p.forEach(function (v, i) { if (i) ctx.lineTo(v[0] * PX, v[1] * PX); else ctx.moveTo(v[0] * PX, v[1] * PX); }); ctx.closePath(); ctx.fill(); }
    function stats() {
      var a = cvT.getContext('2d', { willReadFrequently: true }), b = cvP.getContext('2d', { willReadFrequently: true });
      a.clearRect(0, 0, cvT.width, cvT.height); b.clearRect(0, 0, cvP.width, cvP.height);
      a.globalCompositeOperation = 'lighter'; a.fillStyle = 'rgb(100,0,0)'; solution.forEach(function (p) { drawPoly(a, p); });
      b.globalCompositeOperation = 'lighter'; b.fillStyle = 'rgb(100,0,0)'; pieces.forEach(function (pc) { drawPoly(b, absP(pc)); });
      var da = a.getImageData(0, 0, cvT.width, cvT.height).data, db = b.getImageData(0, 0, cvP.width, cvP.height).data, tgt = 0, diff = 0, dbl = 0;
      for (var i = 0; i < da.length; i += 4) {
        var t = da[i + 3] / 255, u = db[i + 3] / 255;
        tgt += t; diff += Math.abs(t - u);
        if (db[i] > 140) dbl += (db[i] - 100) / 100;
      }
      return [tgt, diff, dbl];
    }
    function isSolved() { var s = stats(); return s[1] <= s[0] * 0.05 && s[2] <= s[0] * 0.03; }
    function check() {
      if (solved) return;
      if (isSolved()) { solved = true; say.textContent = 'shape complete in ' + clock(Date.now() - startT); pieces.forEach(function (pc) { pc.g.classList.add('done'); }); }
    }
    function svgPoint(e) { var r = svg.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * VW, (e.clientY - r.top) / r.height * VH]; }
    function select(pc) { selected = pc; pieces.forEach(function (q) { q.g.classList.toggle('sel', q === pc); }); }
    function load(squareFirst) {
      var raw = squareFirst ? KEYS.map(function (k) { return ccw(DEF[k]); }) : assemble();
      if (!raw) raw = KEYS.map(function (k) { return ccw(DEF[k]); });
      solution = centre(raw); solved = false; selected = null; startT = Date.now();
      svg.innerHTML = '';
      silG = document.createElementNS(NS, 'g'); silG.setAttribute('class', 'tsil'); peekG = document.createElementNS(NS, 'g'); peekG.setAttribute('class', 'tpeek'); pieceG = document.createElementNS(NS, 'g');
      svg.appendChild(silG); svg.appendChild(peekG); svg.appendChild(pieceG);
      verts = []; solution.forEach(function (p) {
        var s = document.createElementNS(NS, 'polygon'); s.setAttribute('points', pts(p)); silG.appendChild(s);
        var s2 = document.createElementNS(NS, 'polygon'); s2.setAttribute('points', pts(p)); peekG.appendChild(s2);
        p.forEach(function (v) { if (!verts.some(function (t) { return dist(t, v) < 1e-4; })) verts.push(v); });
      });
      peekG.style.display = peek ? '' : 'none';
      var order = shuffle(KEYS.slice()), cols = [2.4, 6.2, 10, 13.6];
      pieces = order.map(function (k, i) {
        var c0 = ccw(DEF[k]), cc = cen(c0), local = c0.map(function (v) { return [v[0] - cc[0], v[1] - cc[1]]; });
        var g = document.createElementNS(NS, 'g'), poly = document.createElementNS(NS, 'polygon'); poly.setAttribute('points', pts(local)); poly.setAttribute('fill', COLS[k]); g.appendChild(poly); g.setAttribute('class', 'tp'); pieceG.appendChild(g);
        var pc = { key: k, local: local, x: cols[i % 4] + (Math.random() - .5) * .6, y: 15.4 + Math.floor(i / 4) * 4.6, rot: Math.floor(Math.random() * 8), flip: false, g: g };
        place(pc);
        g.addEventListener('pointerdown', function (e) {
          e.preventDefault(); select(pc); pieceG.appendChild(g); moved = 0;
          var p0 = svgPoint(e), ox = pc.x - p0[0], oy = pc.y - p0[1], t = Date.now();
          try { g.setPointerCapture(e.pointerId); } catch (er) {}
          function mv(ev) { var p = svgPoint(ev); moved += Math.hypot(p[0] - p0[0], p[1] - p0[1]); p0 = p; pc.x = p[0] + ox; pc.y = p[1] + oy; place(pc); }
          function up() {
            g.removeEventListener('pointermove', mv); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up);
            if (moved < 0.35 && Date.now() - t < 500) pc.rot = (pc.rot + 1) % 8;
            snap(pc); check();
          }
          g.addEventListener('pointermove', mv); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
        });
        return pc;
      });
      say.textContent = squareFirst ? 'rebuild the square. drag to move, tap to rotate, flip with F' : 'fill the grey shape. drag to move, tap to rotate, flip with F';
      if (TEST) hooks.tg = { cv: [cvT, cvP], stats: stats, solution: solution, pieces: pieces, absP: absP, snap: snap, check: check, solved: function () { return solved; }, place: place };
    }
    $('tgnew').addEventListener('click', function () { load(false); });
    $('tgsq').addEventListener('click', function () { load(true); });
    $('tgrot').addEventListener('click', function () { if (selected) { selected.rot = (selected.rot + 1) % 8; snap(selected); check(); } });
    $('tgflip').addEventListener('click', function () { if (selected) { selected.flip = !selected.flip; snap(selected); check(); } });
    $('tgpeek').addEventListener('click', function () { peek = !peek; peekG.style.display = peek ? '' : 'none'; this.textContent = peek ? 'hide answer' : 'show answer'; });
    document.addEventListener('keydown', function (e) {
      if (!selected || e.target.tagName === 'INPUT') return;
      if (e.key === 'r' || e.key === 'R') { selected.rot = (selected.rot + 1) % 8; snap(selected); check(); }
      else if (e.key === 'f' || e.key === 'F') { selected.flip = !selected.flip; snap(selected); check(); }
    });
    load(true);
  })();

  if (TEST) window.__brain = hooks;
})();
