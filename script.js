(function () {
  var root = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(id) { return document.getElementById(id); }

  /* theme: button and the T key */
  function setTheme(next) {
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', next === 'dark' ? '#0D0D0B' : '#ECEAE4');
  }
  function flip() { setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'); }
  var btn = $('theme');
  if (btn) btn.addEventListener('click', flip);

  /* menu */
  var nav = $('nav'), burger = $('burger'), menu = $('menu');
  function setMenu(open) {
    if (!nav || !burger) return;
    nav.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  if (burger) burger.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
  if (menu) menu.addEventListener('click', function (e) { if (e.target.tagName === 'A') setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  if (nav) {
    var st = function () { nav.classList.toggle('stuck', window.scrollY > 8); };
    st(); window.addEventListener('scroll', st, { passive: true });
  }

  /* copy email: button and the C key */
  var mail = $('mail'), hint = $('mailhint');
  function copyMail() {
    var m = mail ? mail.getAttribute('data-email') : 'kaatibyusuf@gmail.com';
    function done() { if (hint) { hint.textContent = 'copied'; setTimeout(function () { hint.textContent = 'tap to copy'; }, 1500); } }
    function fb() {
      var t = document.createElement('textarea'); t.value = m; t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (e) {} t.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(m).then(done, fb); else fb();
  }
  if (mail) mail.addEventListener('click', copyMail);
  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var t = e.target, tag = t && t.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || (t && t.isContentEditable)) return;
    if (e.key === 't' || e.key === 'T') flip();
    if ((e.key === 'c' || e.key === 'C') && mail) copyMail();
  });

  /* live clock, Lagos */
  var clock = $('clock'), here = $('here');
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function tick() {
    var now = new Date();
    if (clock) {
      try { clock.textContent = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(now); } catch (e) { clock.textContent = ''; }
    }
    if (here) {
      try {
        var lag = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit', hour12: false }).format(now);
        var off = -now.getTimezoneOffset() / 60 - 1;
        var diff = off === 0 ? 'the same time as you' : (Math.abs(off) + 'h ' + (off < 0 ? 'ahead of' : 'behind') + ' you');
        here.textContent = "It's " + lag + ' where I am, ' + diff + '.';
      } catch (e) {}
    }
  }
  tick(); setInterval(tick, 1000);

  /* scroll reveal and the word-by-word statement */
  var state = $('state');
  if (state) {
    var nodes = Array.prototype.slice.call(state.childNodes);
    state.textContent = '';
    nodes.forEach(function (n) {
      var host = state;
      if (n.nodeType === 1) { host = n.cloneNode(false); state.appendChild(host); n = n.firstChild; }
      (n.textContent || '').split(/\s+/).filter(Boolean).forEach(function (w) {
        var s = document.createElement('span'); s.className = 'w'; s.textContent = w; host.appendChild(s);
        host.appendChild(document.createTextNode(' '));
      });
    });
  }
  function reveal() {
    var rv = document.querySelectorAll('.rv');
    if (!('IntersectionObserver' in window) || reduce) {
      rv.forEach(function (e) { e.classList.add('in'); });
      if (state) { state.classList.add('in'); state.querySelectorAll('.w').forEach(function (w) { w.classList.add('on'); }); }
      return;
    }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    rv.forEach(function (e) { io.observe(e); });
    if (state) {
      var ws = Array.prototype.slice.call(state.querySelectorAll('.w'));
      var so = new IntersectionObserver(function (es) {
        if (!es[0].isIntersecting) return; so.disconnect();
        ws.forEach(function (w, i) { setTimeout(function () { w.classList.add('on'); }, i * 70); });
        setTimeout(function () { state.classList.add('in'); }, ws.length * 70);
      }, { threshold: .3 });
      so.observe(state);
    }
  }
  reveal();

  /* opening paper */
  var un = $('unfold'), ball = $('ball');
  if (un && ball) {
    var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    var C = 100, n = 11, outer = [], inner = [], out = '';
    for (var i = 0; i < n; i++) {
      var a = i / n * Math.PI * 2, ro = 74 + rnd() * 18, ri = 36 + rnd() * 20;
      outer.push([C + Math.cos(a) * ro, C + Math.sin(a) * ro]);
      var b = a + (rnd() - .5) * .3; inner.push([C + Math.cos(b) * ri, C + Math.sin(b) * ri]);
    }
    function tri(p, q, r) {
      var light = Math.max(0, Math.min(1, .5 + (-(p[0] + q[0] + r[0]) / 3 + 100) / 140 + (-(p[1] + q[1] + r[1]) / 3 + 100) / 140 + (rnd() - .5) * .5));
      var v = Math.round(168 + light * 82);
      out += '<polygon points="' + p.map(function (x) { return x.toFixed(1); }).join(',') + ' ' + q.map(function (x) { return x.toFixed(1); }).join(',') + ' ' + r.map(function (x) { return x.toFixed(1); }).join(',') + '" fill="rgb(' + v + ',' + v + ',' + (v - 3) + ')" stroke="rgba(90,88,80,.35)" stroke-width=".6" stroke-linejoin="round"/>';
    }
    for (var k = 0; k < n; k++) {
      var k2 = (k + 1) % n;
      tri(outer[k], outer[k2], inner[k]); tri(inner[k], inner[k2], outer[k2]); tri(inner[k], inner[k2], [C + (rnd() - .5) * 14, C + (rnd() - .5) * 14]);
    }
    ball.innerHTML = out;
    var gone = false;
    function open() {
      if (gone) return; gone = true;
      un.classList.add('go'); root.classList.remove('lock');
      try { sessionStorage.setItem('intro', '1'); } catch (e) {}
      setTimeout(function () { un.style.display = 'none'; }, 1200);
    }
    un.addEventListener('click', open);
    un.addEventListener('wheel', open, { passive: true });
    un.addEventListener('touchmove', open, { passive: true });
    un.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') { e.preventDefault(); open(); } });
    if (!root.classList.contains('no-intro')) un.focus({ preventScroll: true });
  }

  /* noughts and crosses: easy, medium or unbeatable bot */
  var board = $('ttt');
  if (board) {
    var L = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]], cells = [], g, over, sc = { me: 0, bot: 0, d: 0 };
    var say = $('say'), score = $('score'), lvlBtn = $('level');
    var LV = [['easy', 0.7], ['medium', 0.3], ['unbeatable', 0]], li = 1;
    try { var sv = parseInt(localStorage.getItem('tttlv'), 10); if (sv >= 0 && sv < 3) li = sv; } catch (e) {}
    function showLv() { if (lvlBtn) lvlBtn.textContent = 'level: ' + LV[li][0]; }
    function win(b) { for (var i = 0; i < L.length; i++) { var l = L[i]; if (b[l[0]] && b[l[0]] === b[l[1]] && b[l[0]] === b[l[2]]) return { w: b[l[0]], l: l }; } return null; }
    function mm(b, bot) {
      var r = win(b); if (r) return r.w === 'O' ? 10 : -10;
      if (b.every(Boolean)) return 0;
      var best = bot ? -99 : 99;
      for (var i = 0; i < 9; i++) if (!b[i]) { b[i] = bot ? 'O' : 'X'; var v = mm(b, !bot); b[i] = null; best = bot ? Math.max(best, v - 0) : Math.min(best, v); }
      return best;
    }
    function botMove() {
      var best = -99, pick = [];
      for (var i = 0; i < 9; i++) if (!g[i]) { g[i] = 'O'; var v = mm(g, false); g[i] = null; if (v > best) { best = v; pick = [i]; } else if (v === best) pick.push(i); }
      if (Math.random() < LV[li][1]) { pick = []; for (var k = 0; k < 9; k++) if (!g[k]) pick.push(k); }
      g[pick[Math.floor(Math.random() * pick.length)]] = 'O';
    }
    function paint() {
      var r = win(g);
      cells.forEach(function (c, i) { c.textContent = g[i] || ''; c.disabled = !!g[i] || over; c.classList.toggle('win', !!(r && r.l.indexOf(i) > -1)); c.setAttribute('aria-label', 'Square ' + (i + 1) + (g[i] ? ', ' + g[i] : ', empty')); });
    }
    function end() {
      var r = win(g);
      if (r) { over = true; if (r.w === 'X') { sc.me++; say.textContent = 'you won. the bot has been told off'; } else { sc.bot++; say.textContent = 'the bot wins this one'; } }
      else if (g.every(Boolean)) { over = true; sc.d++; say.textContent = li === 2 ? 'a draw, the best anyone gets against this bot' : 'a draw. try again'; }
      score.textContent = 'you ' + sc.me + ' · bot ' + sc.bot + ' · draws ' + sc.d; paint();
    }
    function reset() { g = Array(9).fill(null); over = false; say.textContent = 'your move, you are X'; paint(); }
    for (var q = 0; q < 9; q++) (function (i) {
      var c = document.createElement('button'); c.type = 'button'; board.appendChild(c); cells.push(c);
      c.addEventListener('click', function () {
        if (g[i] || over) return; g[i] = 'X'; end(); if (over) return;
        say.textContent = 'thinking'; paint();
        setTimeout(function () { botMove(); say.textContent = 'your move'; end(); }, 380);
      });
    })(q);
    if (lvlBtn) lvlBtn.addEventListener('click', function () { li = (li + 1) % 3; try { localStorage.setItem('tttlv', li); } catch (e) {} showLv(); sc = { me: 0, bot: 0, d: 0 }; score.textContent = 'you 0 · bot 0 · draws 0'; reset(); });
    showLv();
    $('again').addEventListener('click', reset);
    reset();
  }
})();

/* continue reading, from the blog's saved position */
(function () {
  var l = document.querySelector('.latest'), ix = document.getElementById('postIdx');
  if (!l || !ix) return;
  try {
    var last = localStorage.getItem('bmlast'), f = parseFloat(localStorage.getItem('bm:' + last)), idx = JSON.parse(ix.getAttribute('data-p'));
    if (!last || !idx[last] || !(f > 0.05 && f < 0.97)) return;
    var p = document.createElement('p'), a = document.createElement('a'), m = document.createElement('span');
    p.className = 'latest';
    a.href = 'blog/' + last + '.html'; a.textContent = idx[last];
    m.className = 'muted'; m.textContent = ' · ' + Math.round(f * 100) + '% read';
    p.appendChild(document.createTextNode('Continue reading: ')); p.appendChild(a); p.appendChild(m);
    l.parentNode.insertBefore(p, l);
  } catch (e) {}
})();

