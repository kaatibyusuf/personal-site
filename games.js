/* sudoku and a rubik's cube for the home page */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* ---------- sudoku ---------- */
  var grid = $('sdk');
  if (grid) (function () {
    var LV = [['easy', 42], ['medium', 34], ['hard', 28]], li = 1;
    var sv = parseInt(read('sdklv'), 10); if (sv >= 0 && sv < 3) li = sv;
    var say = $('ssay'), lvlBtn = $('slevel');
    var PE = [], cells = [], puz, cur, sol, sel = -1, done = false, t0 = 0, hints = 0, i, j;

    for (i = 0; i < 81; i++) {
      var r = Math.floor(i / 9), c = i % 9, br = r - r % 3, bc = c - c % 3, list = [];
      for (j = 0; j < 81; j++) {
        if (j === i) continue;
        var rr = Math.floor(j / 9), cc = j % 9;
        if (rr === r || cc === c || (rr - rr % 3 === br && cc - cc % 3 === bc)) list.push(j);
      }
      PE.push(list);
    }
    function used(g, k) { var m = 0, p = PE[k]; for (var q = 0; q < p.length; q++) if (g[p[q]]) m |= 1 << g[p[q]]; return m; }
    function ones(m) { var n = 0; while (m) { n += m & 1; m >>= 1; } return n; }
    function pick(g) {
      var best = -1, bn = 10, bm = 0;
      for (var k = 0; k < 81; k++) if (!g[k]) { var m = used(g, k), n = 9 - ones(m); if (n < bn) { bn = n; best = k; bm = m; if (n === 0) break; } }
      return { i: best, m: bm, n: bn };
    }
    function count(g, lim) {
      var p = pick(g); if (p.i < 0) return 1; if (p.n === 0) return 0;
      var n = 0;
      for (var d = 1; d <= 9; d++) if (!(p.m & (1 << d))) { g[p.i] = d; n += count(g, lim - n); g[p.i] = 0; if (n >= lim) return n; }
      return n;
    }
    function fill(g) {
      var p = pick(g); if (p.i < 0) return true; if (p.n === 0) return false;
      var ds = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
      for (var d = 0; d < 9; d++) if (!(p.m & (1 << ds[d]))) { g[p.i] = ds[d]; if (fill(g)) return true; g[p.i] = 0; }
      return false;
    }
    function make() {
      var g = []; for (var k = 0; k < 81; k++) g.push(0);
      fill(g); sol = g.slice(); puz = g.slice();
      var order = shuffle(Array.apply(null, Array(81)).map(function (_, n) { return n; })), left = 81, target = LV[li][1];
      for (var n = 0; n < 81 && left > target; n++) {
        var k2 = order[n], v = puz[k2]; puz[k2] = 0;
        if (count(puz.slice(), 2) !== 1) puz[k2] = v; else left--;
      }
      cur = puz.slice();
    }
    function bad(k) { var v = cur[k]; if (!v) return false; var p = PE[k]; for (var q = 0; q < p.length; q++) if (cur[p[q]] === v) return true; return false; }
    function paint() {
      var sv2 = sel > -1 ? cur[sel] : 0;
      cells.forEach(function (el, k) {
        el.textContent = cur[k] || '';
        el.className = 'sc' + (k % 9 === 2 || k % 9 === 5 ? ' cr' : '') + (Math.floor(k / 9) % 3 === 2 && k < 72 ? ' rb' : '') +
          (puz[k] ? ' gv' : '') + (k === sel ? ' sl' : (sel > -1 && PE[sel].indexOf(k) > -1 ? ' pr' : '')) +
          (sv2 && cur[k] === sv2 && k !== sel ? ' sm' : '') + (bad(k) ? ' bd' : '');
        el.setAttribute('aria-label', 'Row ' + (Math.floor(k / 9) + 1) + ' column ' + (k % 9 + 1) + (cur[k] ? ', ' + cur[k] : ', empty') + (puz[k] ? ', given' : ''));
      });
    }
    function check() {
      for (var k = 0; k < 81; k++) if (cur[k] !== sol[k]) return;
      done = true;
      var s = Math.round((Date.now() - t0) / 1000);
      say.textContent = 'solved in ' + Math.floor(s / 60) + ':' + pad2(s % 60) + (hints ? ' with ' + hints + (hints === 1 ? ' hint' : ' hints') : '');
    }
    function put(v) {
      if (sel < 0 || done || puz[sel]) return;
      cur[sel] = v; paint(); check();
    }
    function start() {
      done = false; sel = -1; hints = 0;
      say.textContent = 'one moment';
      setTimeout(function () { make(); t0 = Date.now(); say.textContent = 'pick a square, then a number'; paint(); }, 20);
    }
    for (i = 0; i < 81; i++) (function (k) {
      var b = document.createElement('button'); b.type = 'button'; grid.appendChild(b); cells.push(b);
      b.addEventListener('click', function () { sel = k; paint(); });
    })(i);
    var padEl = $('spad');
    for (i = 1; i <= 10; i++) (function (d) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = d === 10 ? '×' : d; b.setAttribute('aria-label', d === 10 ? 'Erase' : 'Number ' + d);
      b.addEventListener('click', function () { put(d === 10 ? 0 : d); });
      padEl.appendChild(b);
    })(i);
    grid.addEventListener('keydown', function (e) {
      if (sel < 0) return;
      if (/^[1-9]$/.test(e.key)) { put(+e.key); e.preventDefault(); }
      else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') { put(0); e.preventDefault(); }
      else {
        var dx = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0, dy = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
        if (dx || dy) { var r2 = Math.min(8, Math.max(0, Math.floor(sel / 9) + dy)), c2 = Math.min(8, Math.max(0, sel % 9 + dx)); sel = r2 * 9 + c2; paint(); cells[sel].focus(); e.preventDefault(); }
      }
    });
    $('shint').addEventListener('click', function () {
      if (done) return;
      var k = sel;
      if (k < 0 || puz[k] || cur[k] === sol[k]) {
        var open = []; for (var n = 0; n < 81; n++) if (cur[n] !== sol[n]) open.push(n);
        if (!open.length) return; k = open[Math.floor(Math.random() * open.length)]; sel = k;
      }
      cur[k] = sol[k]; hints++; paint(); check();
    });
    $('snew').addEventListener('click', start);
    lvlBtn.addEventListener('click', function () { li = (li + 1) % 3; store('sdklv', li); lvlBtn.textContent = 'level: ' + LV[li][0]; start(); });
    lvlBtn.textContent = 'level: ' + LV[li][0];
    start();
  })();

  /* ---------- rubik's cube ---------- */
  var holder = $('cube3d');
  if (holder) (function () {
    var COLORS = { '0,0,1': '#2E9E5B', '0,0,-1': '#2B6CB0', '0,1,0': '#F2F0E8', '0,-1,0': '#F0C419', '1,0,0': '#C8372D', '-1,0,0': '#E8782A' };
    var ORIENT = { '0,0,1': '', '0,0,-1': 'rotateY(180deg)', '1,0,0': 'rotateY(90deg)', '-1,0,0': 'rotateY(-90deg)', '0,1,0': 'rotateX(90deg)', '0,-1,0': 'rotateX(-90deg)' };
    var S = [], stage = $('cstage'), say = $('csay'), moves = 0, scrambled = false, rx = -28, ry = -38;
    var x, y, z, a;

    for (x = -1; x <= 1; x++) for (y = -1; y <= 1; y++) for (z = -1; z <= 1; z++) {
      var p = [x, y, z];
      for (a = 0; a < 3; a++) if (p[a] !== 0) {
        var n = [0, 0, 0]; n[a] = p[a];
        var el = document.createElement('div'); el.className = 'cst';
        el.style.background = COLORS[n.join()];
        holder.appendChild(el);
        S.push({ p: p.slice(), n: n, c: COLORS[n.join()], el: el });
      }
    }
    Object.keys(ORIENT).forEach(function (k) {
      var core = document.createElement('div'); core.className = 'ccore';
      var v = k.split(',').map(Number);
      core.style.transform = 'translate3d(' + v[0] * 88 + 'px,' + (-v[1] * 88) + 'px,' + v[2] * 88 + 'px) ' + ORIENT[k];
      holder.appendChild(core);
    });

    function view() { holder.style.transform = 'rotateX(' + rx + 'deg) rotateY(' + ry + 'deg)'; }
    function draw() {
      S.forEach(function (s) {
        s.el.style.transform = 'translate3d(' + (s.p[0] * 60 + s.n[0] * 30) + 'px,' + (-(s.p[1] * 60 + s.n[1] * 30)) + 'px,' + (s.p[2] * 60 + s.n[2] * 30) + 'px) ' + ORIENT[s.n.join()];
      });
    }
    function rot(v, axis, d) {
      var X = v[0], Y = v[1], Z = v[2];
      if (axis === 0) return d > 0 ? [X, -Z, Y] : [X, Z, -Y];
      if (axis === 1) return d > 0 ? [Z, Y, -X] : [-Z, Y, X];
      return d > 0 ? [-Y, X, Z] : [Y, -X, Z];
    }
    /* [axis, layer, direction]; a plain letter is a clockwise turn seen from that face */
    var MV = { R: [0, 1, -1], L: [0, -1, 1], U: [1, 1, -1], D: [1, -1, 1], F: [2, 1, -1], B: [2, -1, 1] };
    function turn(name) {
      var prime = name.length > 1, m = MV[name[0]], d = prime ? -m[2] : m[2];
      S.forEach(function (s) { if (s.p[m[0]] === m[1]) { s.p = rot(s.p, m[0], d); s.n = rot(s.n, m[0], d); } });
    }
    function solved() {
      var seen = {};
      for (var k = 0; k < S.length; k++) { var key = S[k].n.join(); if (seen[key] && seen[key] !== S[k].c) return false; seen[key] = S[k].c; }
      return true;
    }
    function after() {
      draw();
      if (scrambled && solved()) { say.textContent = 'solved in ' + moves + (moves === 1 ? ' move' : ' moves'); scrambled = false; }
      else say.textContent = scrambled ? moves + (moves === 1 ? ' move' : ' moves') : 'drag to turn the cube';
    }
    function reset() {
      var k = 0;
      for (x = -1; x <= 1; x++) for (y = -1; y <= 1; y++) for (z = -1; z <= 1; z++) {
        var p = [x, y, z];
        for (a = 0; a < 3; a++) if (p[a] !== 0) { var n = [0, 0, 0]; n[a] = p[a]; S[k].p = p.slice(); S[k].n = n; k++; }
      }
      moves = 0; scrambled = false; after();
    }
    function scramble() {
      var names = ['R', 'L', 'U', 'D', 'F', 'B'], last = '';
      for (var k = 0; k < 22; k++) {
        var nm; do { nm = names[Math.floor(Math.random() * 6)]; } while (nm === last);
        last = nm; turn(Math.random() < .5 ? nm : nm + "'");
      }
      moves = 0; scrambled = true; after();
    }

    var mv = $('cmoves');
    ['U', 'R', 'F', 'D', 'L', 'B', "U'", "R'", "F'", "D'", "L'", "B'"].forEach(function (nm) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = nm; b.setAttribute('aria-label', 'Turn ' + nm[0] + (nm.length > 1 ? ' anticlockwise' : ' clockwise'));
      b.addEventListener('click', function () { turn(nm); moves++; after(); });
      mv.appendChild(b);
    });
    $('cscr').addEventListener('click', scramble);
    $('creset').addEventListener('click', reset);

    var drag = null;
    stage.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY }; try { stage.setPointerCapture(e.pointerId); } catch (er) {} stage.classList.add('grab'); });
    stage.addEventListener('pointermove', function (e) {
      if (!drag) return;
      ry += (e.clientX - drag.x) * .5; rx = Math.max(-85, Math.min(85, rx - (e.clientY - drag.y) * .5));
      drag.x = e.clientX; drag.y = e.clientY; view();
    });
    function up() { drag = null; stage.classList.remove('grab'); }
    stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
    view(); draw();
  })();
})();
