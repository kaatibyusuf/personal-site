/* more games: tower of hanoi, mancala, set, go, soma cube, boggle */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var TEST = !!window.BRAIN_TEST, hooks = window.__more = window.__more || {};
  var NS = 'http://www.w3.org/2000/svg';
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function sv(tag, attrs, cls) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (cls) e.setAttribute('class', cls); return e; }
  function clock(ms) { var s = Math.round(ms / 1000); return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60); }
  function saved(key, max, dflt) { var v = parseInt(read(key), 10); return v >= 0 && v < max ? v : dflt; }

  /* ================= tower of hanoi ================= */
  if ($('hn')) (function () {
    var box = $('hn'), say = $('hnsay'), lvl = $('hnlevel'), COL = ['#C4553F', '#E8782A', '#D9A441', '#2E9E5B', '#3E9E8E', '#2B6CB0', '#8A6FB3'];
    var N = 3 + saved('hnn', 5, 1), pegs, sel, hist, done;

    function reset() {
      pegs = [[], [], []]; for (var d = N; d >= 1; d--) pegs[0].push(d);
      sel = -1; hist = []; done = false; lvl.textContent = N + ' discs'; say.textContent = 'move the tower to the right-hand peg. a bigger disc never sits on a smaller one'; render();
    }
    function render() {
      box.innerHTML = '';
      for (var p = 0; p < 3; p++) (function (p2) {
        var b = el('button', 'hpeg' + (p2 === sel ? ' on' : '')); b.type = 'button'; b.setAttribute('aria-label', 'Peg ' + (p2 + 1) + ', ' + pegs[p2].length + ' discs');
        b.appendChild(el('span', 'hrod'));
        var st = el('div', 'hstack');
        pegs[p2].forEach(function (d, k) {
          var disc = el('span', 'hd' + (p2 === sel && k === pegs[p2].length - 1 ? ' lift' : '')); disc.style.width = (26 + d * 66 / N) + '%'; disc.style.background = COL[(d - 1) % COL.length];
          st.appendChild(disc);
        });
        b.appendChild(st); b.addEventListener('click', function () { tap(p2); }); box.appendChild(b);
      })(p);
    }
    function tap(p) {
      if (done) return;
      if (sel < 0) { if (pegs[p].length) sel = p; }
      else if (sel === p) sel = -1;
      else {
        var from = pegs[sel], to = pegs[p], d = from[from.length - 1], t = to[to.length - 1];
        if (!t || d < t) {
          to.push(from.pop()); hist.push([sel, p]); sel = -1;
          var best = Math.pow(2, N) - 1;
          if (pegs[2].length === N) { done = true; say.textContent = 'solved in ' + hist.length + ' moves' + (hist.length === best ? ', the fewest possible' : '. the fewest possible is ' + best); }
          else say.textContent = hist.length + (hist.length === 1 ? ' move' : ' moves') + ', fewest possible ' + best;
        } else { say.textContent = 'a bigger disc cannot sit on a smaller one'; sel = -1; }
      }
      render();
    }
    $('hnundo').addEventListener('click', function () { if (!hist.length || done) return; var m = hist.pop(); pegs[m[0]].push(pegs[m[1]].pop()); sel = -1; say.textContent = hist.length + ' moves'; render(); });
    $('hnnew').addEventListener('click', reset);
    lvl.addEventListener('click', function () { N = N >= 7 ? 3 : N + 1; store('hnn', N - 3); reset(); });
    reset();
  })();

  /* ================= mancala (kalah) ================= */
  if ($('mn')) (function () {
    var LV = [['easy', 0], ['medium', 3], ['hard', 8]], li = saved('mnlv', 3, 1);
    var box = $('mn'), say = $('mnsay'), lvl = $('mnlevel'), s, turn, over, busy, pitEls = [], storeEls = [];

    function sow(b0, i, side) {
      var b = b0.slice(), n = b[i], mine = side === 0 ? 6 : 13, skip = side === 0 ? 13 : 6, j = i; b[i] = 0;
      while (n > 0) { j = (j + 1) % 14; if (j === skip) continue; b[j]++; n--; }
      var own = side === 0 ? j <= 5 : (j >= 7 && j <= 12);
      if (own && b[j] === 1 && b[12 - j] > 0) { b[mine] += b[12 - j] + 1; b[j] = 0; b[12 - j] = 0; }
      return { s: b, extra: j === mine };
    }
    function ended(b) { var a = 0, c = 0, i; for (i = 0; i < 6; i++) a += b[i]; for (i = 7; i < 13; i++) c += b[i]; return a === 0 || c === 0; }
    function finish(b) { var i; for (i = 0; i < 6; i++) { b[6] += b[i]; b[i] = 0; } for (i = 7; i < 13; i++) { b[13] += b[i]; b[i] = 0; } }
    function moves(b, side) { var m = [], i; for (i = side === 0 ? 0 : 7; i < (side === 0 ? 6 : 13); i++) if (b[i] > 0) m.push(i); return m; }
    function search(b, side, depth, alpha, beta) {
      if (ended(b)) { var c = b.slice(); finish(c); return c[13] - c[6]; }
      if (depth === 0) return b[13] - b[6];
      var ms = moves(b, side), best = side === 1 ? -999 : 999;
      for (var k = 0; k < ms.length; k++) {
        var r = sow(b, ms[k], side), v = search(r.s, r.extra ? side : 1 - side, depth - 1, alpha, beta);
        if (side === 1) { if (v > best) best = v; if (best > alpha) alpha = best; } else { if (v < best) best = v; if (best < beta) beta = best; }
        if (beta <= alpha) break;
      }
      return best;
    }
    function aiPick() {
      var ms = moves(s, 1); if (LV[li][1] === 0) return ms[Math.floor(Math.random() * ms.length)];
      var best = -999, pick = [];
      ms.forEach(function (m) { var r = sow(s, m, 1), v = search(r.s, r.extra ? 1 : 0, LV[li][1] - 1, -999, 999); if (v > best) { best = v; pick = [m]; } else if (v === best) pick.push(m); });
      return pick[Math.floor(Math.random() * pick.length)];
    }
    function paint() {
      for (var i = 0; i < 14; i++) {
        var e = i === 6 || i === 13 ? storeEls[i] : pitEls[i]; e.textContent = s[i];
        if (pitEls[i]) { pitEls[i].disabled = over || busy || turn !== 0 || i > 5 || s[i] === 0; pitEls[i].classList.toggle('mine', i < 6); }
      }
    }
    function check() {
      if (!ended(s)) return false;
      finish(s); over = true; paint();
      say.textContent = s[6] > s[13] ? 'you win, ' + s[6] + ' to ' + s[13] : s[6] < s[13] ? 'the bot wins, ' + s[13] + ' to ' + s[6] : 'a draw, ' + s[6] + ' each';
      return true;
    }
    function aiTurn() {
      busy = true; paint();
      setTimeout(function () {
        var m = aiPick(), r = sow(s, m, 1); s = r.s;
        if (check()) { busy = false; paint(); return; }
        if (r.extra) { say.textContent = 'the bot goes again'; aiTurn(); return; }
        turn = 0; busy = false; say.textContent = 'your move. pick a pit on the bottom row'; paint();
      }, 650);
    }
    function play(i) {
      if (over || busy || turn !== 0 || i > 5 || s[i] === 0) return;
      var r = sow(s, i, 0); s = r.s;
      if (check()) return;
      if (r.extra) { say.textContent = 'your last seed landed in your store. go again'; paint(); return; }
      turn = 1; say.textContent = 'the bot is thinking'; aiTurn();
    }
    function build() {
      box.innerHTML = '';
      var order = [13, 12, 11, 10, 9, 8, 7, 0, 1, 2, 3, 4, 5, 6];
      // grid: store13 | top row 12..7 | store6 ; bottom row 0..5
      var st13 = el('div', 'mstore top', '0'); st13.setAttribute('aria-label', 'Bot store'); storeEls[13] = st13; box.appendChild(st13);
      for (var t = 12; t >= 7; t--) (function (i) { var b = el('button', 'mpit'); b.type = 'button'; b.disabled = true; b.setAttribute('aria-label', 'Bot pit'); pitEls[i] = b; box.appendChild(b); })(t);
      var st6 = el('div', 'mstore', '0'); st6.setAttribute('aria-label', 'Your store'); storeEls[6] = st6; box.appendChild(st6);
      for (var u = 0; u < 6; u++) (function (i) { var b = el('button', 'mpit mine'); b.type = 'button'; b.setAttribute('aria-label', 'Your pit ' + (i + 1)); b.addEventListener('click', function () { play(i); }); pitEls[i] = b; box.appendChild(b); })(u);
      st13.style.gridRow = '1 / span 2'; st13.style.gridColumn = '1'; st6.style.gridRow = '1 / span 2'; st6.style.gridColumn = '8';
    }
    function start() {
      s = []; for (var i = 0; i < 14; i++) s.push(i === 6 || i === 13 ? 0 : 4);
      turn = 0; over = false; busy = false; lvl.textContent = 'level: ' + LV[li][0]; say.textContent = 'your move. pick a pit on the bottom row'; paint();
    }
    build();
    $('mnnew').addEventListener('click', start);
    lvl.addEventListener('click', function () { li = (li + 1) % 3; store('mnlv', li); start(); });
    start();
    if (TEST) hooks.mn = { state: function () { return s.slice(); }, over: function () { return over; }, busy: function () { return busy; }, sow: sow, ended: ended };
  })();

  /* ================= set ================= */
  if ($('st')) (function () {
    var box = $('st'), say = $('stsay'), COLS = ['#C4553F', '#2E9E5B', '#6B4FA0'];
    var deck, table, sel, found, t0, over, hintIdx;
    var defs = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' + COLS.map(function (c, i) { return '<pattern id="sp' + i + '" width="3.4" height="4" patternUnits="userSpaceOnUse"><rect width="1.3" height="4" fill="' + c + '"/></pattern>'; }).join('') + '</defs></svg>';
    var SHAPES = [
      'M0,-22 L10,0 L0,22 L-10,0 Z',
      'M-10,-12 A10,10 0 0 1 10,-12 L10,12 A10,10 0 0 1 -10,12 Z',
      'M-9,-14 C-9,-26 6,-24 9,-17 C12,-9 4,-5 7,2 C10,9 12,18 4,22 C-6,26 -12,20 -9,10 C-7,2 -13,-4 -9,-14 Z'
    ];
    function attrs(i) { return { shape: i % 3, color: Math.floor(i / 3) % 3, fill: Math.floor(i / 9) % 3, num: Math.floor(i / 27) % 3 }; }
    function isSet(a, b, c) { var A = attrs(a), B = attrs(b), C = attrs(c); return (A.shape + B.shape + C.shape) % 3 === 0 && (A.color + B.color + C.color) % 3 === 0 && (A.fill + B.fill + C.fill) % 3 === 0 && (A.num + B.num + C.num) % 3 === 0; }
    function findSet(cards) {
      for (var i = 0; i < cards.length; i++) for (var j = i + 1; j < cards.length; j++) for (var k = j + 1; k < cards.length; k++) if (isSet(cards[i], cards[j], cards[k])) return [i, j, k];
      return null;
    }
    function cardSVG(c) {
      var a = attrs(c), n = a.num + 1, xs = n === 1 ? [50] : n === 2 ? [38, 62] : [26, 50, 74], col = COLS[a.color], g = '';
      xs.forEach(function (x) {
        var fill = a.fill === 0 ? col : a.fill === 1 ? 'url(#sp' + a.color + ')' : 'none';
        g += '<path d="' + SHAPES[a.shape] + '" transform="translate(' + x + ' 32)" fill="' + fill + '" stroke="' + col + '" stroke-width="2.4" stroke-linejoin="round"/>';
      });
      return '<svg viewBox="0 0 100 64" aria-hidden="true">' + g + '</svg>';
    }
    function ensure() {
      while (table.length < 12 && deck.length) table.push(deck.pop());
      while (!findSet(table) && deck.length) for (var k = 0; k < 3 && deck.length; k++) table.push(deck.pop());
      if (!findSet(table)) { over = true; say.textContent = 'deck finished. ' + found + ' sets in ' + clock(Date.now() - t0); }
    }
    function render() {
      box.innerHTML = defs;
      table.forEach(function (c, i) {
        var b = el('button', 'scard' + (sel.indexOf(i) > -1 ? ' on' : '') + (hintIdx === i ? ' hint' : '')); b.type = 'button'; b.innerHTML = cardSVG(c);
        var a = attrs(c); b.setAttribute('aria-label', (a.num + 1) + ' ' + ['diamond', 'oval', 'squiggle'][a.shape] + ' ' + ['red', 'green', 'purple'][a.color] + ' ' + ['solid', 'striped', 'empty'][a.fill]);
        b.addEventListener('click', function () { pick(i); }); box.appendChild(b);
      });
    }
    function pick(i) {
      if (over) return; hintIdx = -1;
      var at = sel.indexOf(i); if (at > -1) sel.splice(at, 1); else sel.push(i);
      if (sel.length === 3) {
        var cs = sel.map(function (k) { return table[k]; });
        if (isSet(cs[0], cs[1], cs[2])) {
          found++; var rm = sel.slice().sort(function (a, b) { return b - a; });
          if (table.length > 12) rm.forEach(function (k) { table.splice(k, 1); });
          else rm.sort(function (a, b) { return a - b; }).forEach(function (k) { table[k] = deck.length ? deck.pop() : null; });
          table = table.filter(function (c) { return c != null; });
          sel = []; say.textContent = 'set. ' + found + ' found, ' + deck.length + ' cards left in the deck'; ensure();
        } else { say.textContent = 'not a set. each feature must be all the same or all different'; sel = []; }
      }
      render();
    }
    function start() {
      deck = shuffle(Array.apply(null, Array(81)).map(function (_, n) { return n; })); table = []; sel = []; found = 0; over = false; hintIdx = -1; t0 = Date.now();
      say.textContent = 'tap three cards that make a set'; ensure(); render();
    }
    $('stnew').addEventListener('click', start);
    $('sthint').addEventListener('click', function () { if (over) return; var f = findSet(table); if (f) { sel = []; hintIdx = f[Math.floor(Math.random() * 3)]; render(); } });
    start();
    if (TEST) hooks.st = { table: function () { return table.slice(); }, findSet: findSet, isSet: isSet, over: function () { return over; }, found: function () { return found; }, deck: function () { return deck.length; } };
  })();

  /* ================= go ================= */
  if ($('goboard')) (function () {
    var LV = [['5 x 5', 5, 2.5], ['7 x 7', 7, 4.5], ['9 x 9', 9, 6.5]], li = saved('golv', 3, 0);
    var host = $('goboard'), say = $('gosay'), lvl = $('golevel'), N, NB, b, ko, last, passes, over, busy, turn, caps;

    function mk(n) {
      NB = []; for (var i = 0; i < n * n; i++) { var x = i % n, y = (i / n) | 0, r = []; if (x > 0) r.push(i - 1); if (x < n - 1) r.push(i + 1); if (y > 0) r.push(i - n); if (y < n - 1) r.push(i + n); NB.push(r); }
    }
    function group(bd, i) {
      var c = bd[i], seen = {}, st = [i], g = [], libs = {}; seen[i] = 1;
      while (st.length) { var k = st.pop(); g.push(k); NB[k].forEach(function (nn) { if (bd[nn] === 0) libs[nn] = 1; else if (bd[nn] === c && !seen[nn]) { seen[nn] = 1; st.push(nn); } }); }
      return { g: g, libs: Object.keys(libs).length };
    }
    function tryPlay(bd, i, c, koIdx) {
      if (bd[i] !== 0 || i === koIdx) return null;
      var nb = bd.slice(), opp = 3 - c, captured = 0, capIdx = -1; nb[i] = c;
      NB[i].forEach(function (nn) { if (nb[nn] === opp) { var g = group(nb, nn); if (g.libs === 0) { g.g.forEach(function (k) { nb[k] = 0; }); captured += g.g.length; capIdx = g.g[0]; } } });
      var own = group(nb, i); if (own.libs === 0) return null;
      return { b: nb, captured: captured, ko: (captured === 1 && own.g.length === 1 && own.libs === 1) ? capIdx : -1, own: own };
    }
    function area(bd) {
      var bl = 0, wh = 0, seen = {}, i;
      for (i = 0; i < bd.length; i++) {
        if (bd[i] === 1) bl++; else if (bd[i] === 2) wh++;
        else if (!seen[i]) {
          var st = [i], reg = [], borders = {}; seen[i] = 1;
          while (st.length) { var k = st.pop(); reg.push(k); NB[k].forEach(function (nn) { if (bd[nn] === 0) { if (!seen[nn]) { seen[nn] = 1; st.push(nn); } } else borders[bd[nn]] = 1; }); }
          if (borders[1] && !borders[2]) bl += reg.length; else if (borders[2] && !borders[1]) wh += reg.length;
        }
      }
      return [bl, wh];
    }
    function aiMove(userPassed) {
      var best = null, bs = -99, c = (N - 1) / 2, i;
      for (i = 0; i < b.length; i++) {
        var r = tryPlay(b, i, 2, ko); if (!r) continue;
        var eye = true; NB[i].forEach(function (nn) { if (b[nn] !== 2) eye = false; });
        if (eye && r.captured === 0) continue;
        var sc = Math.random() * 1.2 + r.captured * 10;
        if (r.own.libs === 1 && r.captured === 0) sc -= 9;
        NB[i].forEach(function (nn) {
          if (b[nn] === 2) { var g0 = group(b, nn); if (g0.libs === 1 && r.own.libs > 1) sc += 7; }
          if (b[nn] === 1) { var g1 = group(r.b, nn); if (g1.libs === 1) sc += 4; }
        });
        sc += r.own.libs * 0.25;
        var x = i % N, y = (i / N) | 0;
        if (last >= 0) { var d = Math.abs(x - last % N) + Math.abs(y - ((last / N) | 0)); if (d <= 2) sc += 1.5; }
        sc -= 0.15 * (Math.abs(x - c) + Math.abs(y - c));
        if (sc > bs) { bs = sc; best = { i: i, r: r }; }
      }
      if (userPassed) { var a = area(b); if (a[1] + LV[li][2] > a[0]) return null; }
      if (!best || bs < -2) return null;
      return best;
    }
    function draw() {
      host.innerHTML = '';
      var s = sv('svg', { viewBox: (-0.8) + ' ' + (-0.8) + ' ' + (N - 1 + 1.6) + ' ' + (N - 1 + 1.6), role: 'img', 'aria-label': 'Go board' }, 'gosvg');
      s.appendChild(sv('rect', { x: -0.8, y: -0.8, width: N - 1 + 1.6, height: N - 1 + 1.6, rx: 0.25 }, 'goboard'));
      for (var k = 0; k < N; k++) { s.appendChild(sv('line', { x1: 0, y1: k, x2: N - 1, y2: k }, 'goline')); s.appendChild(sv('line', { x1: k, y1: 0, x2: k, y2: N - 1 }, 'goline')); }
      var stars = N === 9 ? [[2, 2], [6, 2], [2, 6], [6, 6], [4, 4]] : N === 7 ? [[3, 3]] : [[2, 2]];
      stars.forEach(function (p) { s.appendChild(sv('circle', { cx: p[0], cy: p[1], r: 0.09 }, 'gostar')); });
      for (var i = 0; i < b.length; i++) {
        var x = i % N, y = (i / N) | 0;
        if (b[i]) {
          s.appendChild(sv('circle', { cx: x, cy: y, r: 0.46 }, b[i] === 1 ? 'gob' : 'gow'));
          if (i === last) s.appendChild(sv('circle', { cx: x, cy: y, r: 0.16 }, b[i] === 1 ? 'gomk w' : 'gomk'));
        } else if (i === ko) s.appendChild(sv('rect', { x: x - 0.16, y: y - 0.16, width: 0.32, height: 0.32 }, 'goko'));
        var hit = sv('rect', { x: x - 0.5, y: y - 0.5, width: 1, height: 1, fill: 'transparent' }, 'gohit'); hit.setAttribute('data-i', i);
        (function (idx) { hit.addEventListener('click', function () { human(idx); }); })(i);
        s.appendChild(hit);
      }
      host.appendChild(s);
    }
    function status() {
      var a = area(b); say.textContent = (turn === 0 ? 'your move. ' : 'the bot is thinking. ') + 'black ' + a[0] + ', white ' + a[1] + ' + ' + LV[li][2] + ' komi. captured: you ' + caps[0] + ', bot ' + caps[1];
    }
    function end() {
      over = true; var a = area(b), w = a[1] + LV[li][2], diff = Math.abs(a[0] - w);
      say.textContent = (a[0] > w ? 'you win by ' : 'the bot wins by ') + diff + '. black ' + a[0] + ', white ' + a[1] + ' + ' + LV[li][2] + ' komi'; draw();
    }
    function aiTurn(userPassed) {
      busy = true; turn = 1; status();
      setTimeout(function () {
        var m = aiMove(userPassed);
        if (!m) { passes++; if (passes >= 2) { busy = false; end(); return; } last = -1; ko = -1; say.textContent = 'the bot passes. play on or press pass to finish'; }
        else { b = m.r.b; caps[1] += m.r.captured; ko = m.r.ko; last = m.i; passes = 0; }
        turn = 0; busy = false; draw(); if (m) status();
      }, 450);
    }
    function human(i) {
      if (over || busy || turn !== 0) return;
      var r = tryPlay(b, i, 1, ko);
      if (!r) { say.textContent = b[i] ? 'that point is taken' : i === ko ? 'ko: you cannot retake at once' : 'no moves there. a stone needs a liberty'; return; }
      b = r.b; caps[0] += r.captured; ko = r.ko; last = i; passes = 0; draw(); aiTurn(false);
    }
    function pass() {
      if (over || busy || turn !== 0) return;
      passes++; last = -1; ko = -1;
      if (passes >= 2) { end(); return; }
      draw(); aiTurn(true);
    }
    function start() {
      N = LV[li][1]; mk(N); b = []; for (var i = 0; i < N * N; i++) b.push(0);
      ko = -1; last = -1; passes = 0; over = false; busy = false; turn = 0; caps = [0, 0]; lvl.textContent = 'board: ' + LV[li][0]; draw(); status();
    }
    $('gonew').addEventListener('click', start);
    $('gopass').addEventListener('click', pass);
    lvl.addEventListener('click', function () { li = (li + 1) % 3; store('golv', li); start(); });
    start();
    if (TEST) hooks.go = { rules: function (n) { mk(n); return { tryPlay: tryPlay, area: area, group: group }; }, restore: function () { mk(N); }, board: function () { return b.slice(); }, over: function () { return over; }, busy: function () { return busy; } };
  })();

  /* ================= soma cube ================= */
  if ($('sm')) (function () {
    var PIECES = [
      { n: 'V', c: [[0, 0, 0], [1, 0, 0], [0, 1, 0]], col: '#C4553F' },
      { n: 'L', c: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [0, 1, 0]], col: '#E8782A' },
      { n: 'T', c: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [1, 1, 0]], col: '#D9A441' },
      { n: 'Z', c: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [2, 1, 0]], col: '#2E9E5B' },
      { n: 'A', c: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 0, 1]], col: '#3E9E8E' },
      { n: 'B', c: [[0, 1, 0], [1, 1, 0], [1, 0, 0], [0, 1, 1]], col: '#2B6CB0' },
      { n: 'P', c: [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]], col: '#8A6FB3' }
    ];
    var layersEl = $('sm'), trayEl = $('smtray'), prevEl = $('smprev'), say = $('smsay');
    var ROT = [], occ, placed, cur, curCubes, ghost = [];

    (function () {
      var perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
      perms.forEach(function (p) {
        for (var m = 0; m < 8; m++) {
          var sg = [(m & 1) ? -1 : 1, (m & 2) ? -1 : 1, (m & 4) ? -1 : 1];
          var M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (var r = 0; r < 3; r++) M[r][p[r]] = sg[r];
          var det = M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
          if (det === 1) ROT.push(M);
        }
      });
    })();
    function apply(M, v) { return [M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2], M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2], M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2]]; }
    function norm(cs) {
      var mn = [9, 9, 9]; cs.forEach(function (c) { for (var a = 0; a < 3; a++) mn[a] = Math.min(mn[a], c[a]); });
      return cs.map(function (c) { return [c[0] - mn[0], c[1] - mn[1], c[2] - mn[2]]; }).sort(function (p, q) { return (p[2] - q[2]) || (p[1] - q[1]) || (p[0] - q[0]); });
    }
    function key(cs) { return cs.map(function (c) { return c.join(''); }).join('|'); }
    var ORI = PIECES.map(function (p) { var seen = {}, out = []; ROT.forEach(function (M) { var o = norm(p.c.map(function (c) { return apply(M, c); })), k = key(o); if (!seen[k]) { seen[k] = 1; out.push(o); } }); return out; });
    var AX = [
      [[1, 0, 0], [0, 0, -1], [0, 1, 0]],
      [[0, 0, 1], [0, 1, 0], [-1, 0, 0]],
      [[0, -1, 0], [1, 0, 0], [0, 0, 1]]
    ];
    function idx(x, y, z) { return z * 9 + y * 3 + x; }
    function cellsAt(cubes, x, y, z) { var r = cubes[0]; return cubes.map(function (c) { return [c[0] - r[0] + x, c[1] - r[1] + y, c[2] - r[2] + z]; }); }
    function fits(cells) { return cells.every(function (c) { return c[0] >= 0 && c[0] < 3 && c[1] >= 0 && c[1] < 3 && c[2] >= 0 && c[2] < 3 && occ[idx(c[0], c[1], c[2])] < 0; }); }

    function solve(occ0, used) {
      var o = occ0.slice(), u = used.slice();
      function go() {
        var f = -1; for (var i = 0; i < 27; i++) if (o[i] < 0) { f = i; break; }
        if (f < 0) return [];
        var fz = Math.floor(f / 9), fy = Math.floor((f % 9) / 3), fx = f % 3;
        for (var p = 0; p < 7; p++) { if (u[p]) continue;
          for (var k = 0; k < ORI[p].length; k++) { var cs = ORI[p][k];
            for (var q = 0; q < cs.length; q++) {
              var cells = cs.map(function (c) { return [c[0] - cs[q][0] + fx, c[1] - cs[q][1] + fy, c[2] - cs[q][2] + fz]; });
              if (!cells.every(function (c) { return c[0] >= 0 && c[0] < 3 && c[1] >= 0 && c[1] < 3 && c[2] >= 0 && c[2] < 3 && o[idx(c[0], c[1], c[2])] < 0; })) continue;
              cells.forEach(function (c) { o[idx(c[0], c[1], c[2])] = p; }); u[p] = true;
              var rest = go(); if (rest) { rest.unshift({ piece: p, cells: cells }); return rest; }
              cells.forEach(function (c) { o[idx(c[0], c[1], c[2])] = -1; }); u[p] = false;
            } } }
        return null;
      }
      return go();
    }
    function paintLayers() {
      layersEl.innerHTML = '';
      for (var z = 0; z < 3; z++) {
        var wrap = el('div', 'szl'), grid = el('div', 'szg');
        for (var y = 2; y >= 0; y--) for (var x = 0; x < 3; x++) (function (X, Y, Z) {
          var i = idx(X, Y, Z), b = el('button', 'sc3'); b.type = 'button'; b.setAttribute('aria-label', 'Layer ' + (Z + 1) + ', column ' + (X + 1) + ', row ' + (Y + 1));
          if (occ[i] > -1) b.style.background = PIECES[occ[i]].col;
          var g = ghost.filter(function (c) { return c.i === i; })[0]; if (g) b.classList.add(g.ok ? 'gh' : 'gx');
          b.addEventListener('click', function () { click(X, Y, Z); });
          b.addEventListener('mouseenter', function () { hover(X, Y, Z); }); b.addEventListener('mouseleave', function () { ghost = []; paintLayers(); });
          grid.appendChild(b);
        })(x, y, z);
        wrap.appendChild(grid); wrap.appendChild(el('span', 'szt', z === 0 ? 'bottom' : z === 1 ? 'middle' : 'top')); layersEl.appendChild(wrap);
      }
    }
    function paintTray() {
      trayEl.innerHTML = '';
      PIECES.forEach(function (p, i) {
        var b = el('button', 'smp' + (cur === i ? ' on' : '') + (placed[i] ? ' used' : '')); b.type = 'button'; b.setAttribute('aria-label', 'Piece ' + p.n + (placed[i] ? ', placed. tap to take back' : ''));
        var sw = el('span', 'smw'); sw.style.background = p.col; b.appendChild(sw); b.appendChild(el('span', '', p.n + ' · ' + p.c.length));
        b.addEventListener('click', function () { if (placed[i]) removePiece(i); else choose(i); }); trayEl.appendChild(b);
      });
    }
    function paintPrev() {
      prevEl.innerHTML = '';
      if (cur < 0) { prevEl.appendChild(el('span', 'smhint', 'pick a piece')); return; }
      var zmax = 0; curCubes.forEach(function (c) { zmax = Math.max(zmax, c[2]); });
      for (var z = 0; z <= zmax; z++) {
        var g = el('div', 'smg');
        for (var y = 2; y >= 0; y--) for (var x = 0; x < 3; x++) { var c = el('i', ''); if (curCubes.some(function (q) { return q[0] === x && q[1] === y && q[2] === z; })) c.style.background = PIECES[cur].col; g.appendChild(c); }
        prevEl.appendChild(g);
      }
    }
    function choose(i) { cur = i; curCubes = ORI[i][0]; ghost = []; paintTray(); paintPrev(); paintLayers(); say.textContent = 'turn the piece, then tap a square. that square gets the piece\'s lowest back corner'; }
    function turn(a) { if (cur < 0) return; curCubes = norm(curCubes.map(function (c) { return apply(AX[a], c); })); paintPrev(); }
    function hover(x, y, z) {
      if (cur < 0 || placed[cur]) return;
      var cells = cellsAt(curCubes, x, y, z), ok = fits(cells); ghost = cells.filter(function (c) { return c[0] >= 0 && c[0] < 3 && c[1] >= 0 && c[1] < 3 && c[2] >= 0 && c[2] < 3; }).map(function (c) { return { i: idx(c[0], c[1], c[2]), ok: ok }; });
      paintLayers();
    }
    function put(p, cells) { cells.forEach(function (c) { occ[idx(c[0], c[1], c[2])] = p; }); placed[p] = cells; }
    function removePiece(p) { placed[p].forEach(function (c) { occ[idx(c[0], c[1], c[2])] = -1; }); placed[p] = null; cur = p; curCubes = ORI[p][0]; ghost = []; refresh(); }
    function refresh() { paintTray(); paintPrev(); paintLayers(); var n = placed.filter(Boolean).length; if (n === 7) say.textContent = 'cube complete'; else if (n) say.textContent = n + ' of 7 pieces placed'; }
    function click(x, y, z) {
      var o = occ[idx(x, y, z)];
      if (o > -1) { removePiece(o); return; }
      if (cur < 0) { say.textContent = 'pick a piece first'; return; }
      if (placed[cur]) { say.textContent = 'that piece is already placed. tap it in the tray to take it back'; return; }
      var cells = cellsAt(curCubes, x, y, z);
      if (!fits(cells)) { say.textContent = 'it does not fit there'; return; }
      put(cur, cells); ghost = [];
      var next = -1; for (var k = 0; k < 7; k++) if (!placed[(cur + 1 + k) % 7]) { next = (cur + 1 + k) % 7; break; }
      cur = next; curCubes = next > -1 ? ORI[next][0] : []; refresh();
    }
    function hint() {
      var used = placed.map(Boolean), sol = solve(occ, used);
      if (!sol) { say.textContent = 'these pieces cannot make the cube. take one back'; return; }
      if (!sol.length) return;
      var s0 = sol[0]; put(s0.piece, s0.cells); if (cur === s0.piece) { cur = -1; curCubes = []; } refresh(); say.textContent = 'placed the ' + PIECES[s0.piece].n + ' piece. ' + placed.filter(Boolean).length + ' of 7';
    }
    function reset() { occ = []; for (var i = 0; i < 27; i++) occ.push(-1); placed = [null, null, null, null, null, null, null]; cur = -1; curCubes = []; ghost = []; say.textContent = 'build a 3 x 3 x 3 cube from all seven pieces'; refresh(); }
    $('smx').addEventListener('click', function () { turn(0); });
    $('smy').addEventListener('click', function () { turn(1); });
    $('smz').addEventListener('click', function () { turn(2); });
    $('smhint').addEventListener('click', hint);
    $('smnew').addEventListener('click', reset);
    reset();
    if (TEST) hooks.sm = { orientations: ORI.map(function (o) { return o.length; }), solve: function () { return solve(occ.map(function () { return -1; }), [0, 0, 0, 0, 0, 0, 0].map(Boolean)); }, choose: choose, setCubes: function (c) { curCubes = c; }, click: click, placed: function () { return placed.filter(Boolean).length; }, key: key, ORI: ORI, occ: function () { return occ.slice(); } };
  })();

  /* ================= boggle ================= */
  if ($('bg')) (function () {
    var DICE = ['AAEEGN', 'ELRTTY', 'AOOTTW', 'ABBJOO', 'EHRTVW', 'CIMOTU', 'DISTTY', 'EIOSST', 'DELRVY', 'ACHOPS', 'HIMNQU', 'EEINSU', 'EEGHNW', 'AFFKPS', 'HLNNRZ', 'DEILRX'];
    var host = $('bg'), say = $('bgsay'), wordEl = $('bgword'), list = $('bglist'), timerEl = $('bgtime'), input = $('bgin'), out = $('bgout');
    var WORDS = null, PREFIX = null, loading = null, tiles = [], cells = [], path = [], found = [], score = 0, timer = null, left = 0, running = false;

    function load() {
      if (WORDS) return Promise.resolve();
      if (loading) return loading;
      loading = fetch('boggle-words.txt').then(function (r) { return r.text(); }).then(function (t) {
        WORDS = {}; PREFIX = {};
        t.split('\n').forEach(function (w) { w = w.trim(); if (w.length < 3) return; WORDS[w] = 1; for (var i = 1; i <= w.length; i++) PREFIX[w.slice(0, i)] = 1; });
      });
      return loading;
    }
    function face(t) { return t === 'Q' ? 'qu' : t.toLowerCase(); }
    function adj(a, b) { var dx = Math.abs(a % 4 - b % 4), dy = Math.abs(Math.floor(a / 4) - Math.floor(b / 4)); return a !== b && dx <= 1 && dy <= 1; }
    function trace(word) {
      var res = null;
      function go(pos, used, p, ph) {
        if (res) return;
        if (pos === word.length) { res = p.slice(); return; }
        for (var i = 0; i < 16; i++) {
          if (used[i]) continue; if (p.length && !adj(p[p.length - 1], i)) continue;
          var f = face(tiles[i]); if (word.substr(pos, f.length) !== f) continue;
          used[i] = true; p.push(i); go(pos + f.length, used, p); p.pop(); used[i] = false;
        }
      }
      go(0, {}, [], 0); return res;
    }
    function solveAll() {
      var got = {};
      function go(i, used, str) {
        var s = str + face(tiles[i]); if (!PREFIX[s]) return;
        if (s.length >= 3 && WORDS[s]) got[s] = 1;
        used[i] = true;
        for (var j = 0; j < 16; j++) if (!used[j] && adj(i, j)) go(j, used, s);
        used[i] = false;
      }
      for (var i = 0; i < 16; i++) go(i, {}, '');
      return Object.keys(got);
    }
    function pts(w) { var n = w.length; return n <= 4 ? 1 : n === 5 ? 2 : n === 6 ? 3 : n === 7 ? 5 : 11; }
    function paint() {
      cells.forEach(function (c, i) {
        c.textContent = running ? face(tiles[i]).toUpperCase().replace('QU', 'Qu') : (tiles.length ? '·' : '');
        c.disabled = !running; c.classList.toggle('on', path.indexOf(i) > -1); c.classList.toggle('last', path.length && path[path.length - 1] === i);
      });
      wordEl.textContent = path.map(function (i) { return face(tiles[i]); }).join('');
    }
    function tap(i) {
      if (!running) return;
      if (path.length && path[path.length - 1] === i) path.pop();
      else if (path.indexOf(i) === -1 && (!path.length || adj(path[path.length - 1], i))) path.push(i);
      paint();
    }
    function submit(w) {
      if (!running) return; w = (w || '').toLowerCase().replace(/[^a-z]/g, '');
      if (w.length < 3) { say.textContent = 'words need three letters or more'; return; }
      if (found.indexOf(w) > -1) { say.textContent = 'you already found ' + w; return; }
      if (!trace(w)) { say.textContent = w + ' is not on the board'; return; }
      if (!WORDS[w]) { say.textContent = w + ' is not in the word list'; return; }
      found.push(w); score += pts(w); say.textContent = '+' + pts(w) + ' for ' + w + '. ' + score + ' points'; path = []; input.value = '';
      var li = el('li', '', w); list.insertBefore(li, list.firstChild); paint();
    }
    function tick() {
      left--; timerEl.textContent = clock(left * 1000); if (left <= 0) stop();
    }
    function stop() {
      clearInterval(timer); running = false; path = []; paint();
      var all = solveAll(), missed = all.filter(function (w) { return found.indexOf(w) === -1; }).sort(function (a, b) { return b.length - a.length || (a < b ? -1 : 1); });
      say.textContent = 'time. ' + found.length + ' words, ' + score + ' points, out of ' + all.length + ' possible words';
      out.textContent = missed.length ? 'longest you missed: ' + missed.slice(0, 8).join(', ') : 'you found every word';
      $('bggo').textContent = 'new board';
    }
    function start() {
      say.textContent = 'loading the word list'; $('bggo').disabled = true;
      load().then(function () {
        var d = shuffle(DICE.slice()); tiles = d.map(function (s) { return s[Math.floor(Math.random() * 6)]; });
        found = []; score = 0; path = []; list.innerHTML = ''; out.textContent = ''; left = 180; running = true; timerEl.textContent = '3:00'; $('bggo').disabled = false; $('bggo').textContent = 'stop';
        paint(); say.textContent = 'tap letters in a chain, then press enter. you have three minutes'; clearInterval(timer); timer = setInterval(tick, 1000);
        if (TEST) hooks.bg = { tiles: function () { return tiles.slice(); }, solveAll: solveAll, submit: submit, score: function () { return score; }, found: function () { return found.slice(); }, trace: trace, stop: stop };
      }).catch(function () { say.textContent = 'could not load the word list. serve the site over http'; $('bggo').disabled = false; });
    }
    for (var q = 0; q < 16; q++) (function (i) { var b = el('button', 'bgt', ''); b.type = 'button'; b.disabled = true; b.addEventListener('click', function () { tap(i); }); host.appendChild(b); cells.push(b); })(q);
    for (var z = 0; z < 16; z++) tiles.push('·');
    paint(); tiles = [];
    $('bggo').addEventListener('click', function () { if (running) stop(); else start(); });
    $('bgok').addEventListener('click', function () { var w = path.length ? wordEl.textContent : input.value; submit(w); });
    $('bgclear').addEventListener('click', function () { path = []; input.value = ''; paint(); });
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submit(input.value); } });
    document.addEventListener('keydown', function (e) { if (running && e.key === 'Enter' && e.target !== input && path.length) { submit(wordEl.textContent); } });
  })();
})();
