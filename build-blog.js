/* Builds the blog. No installs needed. Run:  node build-blog.js
   Write posts as posts/my-post.md. Output goes to blog/ (commit it). */
const fs = require('fs'), path = require('path');
const SITE = 'https://www.kaatibyusuf.com';          // used only for the RSS feed and share links
const ROOT = __dirname, POSTS = path.join(ROOT, 'posts'), OUT = path.join(ROOT, 'blog');

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const safeUrl = u => /^(https?:|mailto:|\/|\.\/|\.\.\/|#)/i.test(u) || !/^[a-z]+:/i.test(u) ? u : '#';

function inline(t) {
  const codes = [];
  t = t.replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return '\u0000' + (codes.length - 1) + '\u0000'; });
  t = esc(t);
  t = t.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, a, u) => '<img src="' + safeUrl(u) + '" alt="' + a + '" loading="lazy">');
  t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, a, u) => { const ext = /^https?:/i.test(u); return '<a href="' + safeUrl(u) + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + '>' + a + '</a>'; });
  t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
  return t.replace(/\u0000(\d+)\u0000/g, (_, i) => '<code>' + esc(codes[i]) + '</code>');
}

function markdown(src) {
  const lines = src.replace(/\r\n/g, '\n').split('\n'); let out = [], i = 0;
  const isBlock = l => /^(#{1,4}\s|>\s?|[-*]\s|\d+\.\s|```|---+\s*$)/.test(l);
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    if (l.startsWith('```')) { const b = []; i++; while (i < lines.length && !lines[i].startsWith('```')) b.push(lines[i++]); i++; out.push('<pre><code>' + esc(b.join('\n')) + '</code></pre>'); continue; }
    let m = l.match(/^(#{1,4})\s+(.*)/);
    if (m) { const n = Math.min(4, m[1].length + 1); out.push('<h' + n + '>' + inline(m[2]) + '</h' + n + '>'); i++; continue; }
    if (/^---+\s*$/.test(l)) { out.push('<hr>'); i++; continue; }
    if (/^>\s?/.test(l)) { const b = []; while (i < lines.length && /^>\s?/.test(lines[i])) b.push(lines[i++].replace(/^>\s?/, '')); out.push('<blockquote>' + markdown(b.join('\n')) + '</blockquote>'); continue; }
    if (/^[-*]\s/.test(l)) { const b = []; while (i < lines.length && /^[-*]\s/.test(lines[i])) b.push('<li>' + inline(lines[i++].replace(/^[-*]\s/, '')) + '</li>'); out.push('<ul>' + b.join('') + '</ul>'); continue; }
    if (/^\d+\.\s/.test(l)) { const st = parseInt(l, 10), b = []; while (i < lines.length && /^\d+\.\s/.test(lines[i])) b.push('<li>' + inline(lines[i++].replace(/^\d+\.\s/, '')) + '</li>'); out.push('<ol' + (st > 1 ? ' start="' + st + '"' : '') + '>' + b.join('') + '</ol>'); continue; }
    const p = []; while (i < lines.length && lines[i].trim() && !isBlock(lines[i])) p.push(lines[i++]); out.push('<p>' + inline(p.join(' ')) + '</p>');
  }
  return out.join('\n');
}

function parse(file, dir = POSTS) {
  const raw = fs.readFileSync(path.join(dir, file), 'utf8').replace(/^﻿/, ''), meta = {}; let body = raw;
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (m) { body = raw.slice(m[0].length); m[1].split(/\r?\n/).forEach(l => { const k = l.match(/^(\w+):\s*(.*)$/); if (k) meta[k[1].toLowerCase()] = k[2].trim().replace(/^["']|["']$/g, ''); }); }
  const slug = file.replace(/\.md$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const defs = {}, order = [];
  body = body.replace(/^\[\^([\w-]+)\]:[ \t]*(.+)$/gm, (_, k, t) => { defs[k] = t.trim(); return ''; });
  body = body.replace(/\[\^([\w-]+)\]/g, (m, k) => { if (!defs[k]) return m; if (order.indexOf(k) < 0) order.push(k); return '\u0001' + k + '\u0001'; });
  const words = body.split(/\s+/).filter(Boolean).length;
  let html = markdown(body);
  if (order.length) {
    const seen = {};
    html = html.replace(/\u0001([\w-]+)\u0001/g, (_, k) => { const n = order.indexOf(k) + 1, first = !seen[k]; seen[k] = 1; return '<sup class="fn"><a ' + (first ? 'id="fnref-' + n + '" ' : '') + 'href="#fn-' + n + '" aria-label="Source ' + n + '">' + n + '</a></sup>'; });
    html += '\n<ol class="notes">' + order.map((k, i) => '<li id="fn-' + (i + 1) + '">' + inline(defs[k]) + ' <a class="fnback" href="#fnref-' + (i + 1) + '" aria-label="Back to the text">\u21a9</a></li>').join('') + '</ol>';
  }
  return { slug, title: meta.title || slug, date: meta.date || '1970-01-01', summary: meta.summary || '', draft: /^(true|yes)$/i.test(meta.draft || ''), html, mins: Math.max(1, Math.round(words / 200)) };
}
const fmt = d => { const x = new Date(d + 'T00:00:00Z'); return isNaN(x) ? d : x.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); };

const head = (title, desc, rel, extra = '') => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:type" content="article">
  <meta name="theme-color" content="#ECEAE4">
  <link rel="alternate" type="application/rss+xml" title="Abdulsamad Yusuf" href="${rel}blog/feed.xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Geist:wght@400;500;600;700&family=Caveat:wght@500&display=swap" rel="stylesheet">
  <script>(function(){var d=document.documentElement;d.classList.add('js');var t=null;try{t=localStorage.getItem('theme')}catch(e){}if(!t)t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';d.setAttribute('data-theme',t);})();</script>
  <link rel="stylesheet" href="${rel}style.css">${extra}
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <header class="nav" id="nav">
    <a class="brand" href="${rel}index.html" aria-label="Home">Abdulsamad</a>
    <div class="bar">
      <nav id="menu" aria-label="Primary">
        <a href="${rel}projects.html">projects</a>
        <a href="${rel}index.html#writing">writing</a>
        <a href="${rel}blog/index.html">blog</a>
        <a href="${rel}collections.html">collections</a>
        <a href="${rel}papers.html">papers</a>
        <a href="${rel}reading.html">reading</a>
        <a href="${rel}games.html">games</a>
        <a href="${rel}index.html#about">about</a>
        <a href="${rel}index.html#contact">contact</a>
      </nav>
      <button class="theme" id="theme" type="button" aria-label="Switch between light and dark theme">
        <svg class="i-sun" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
        <svg class="i-moon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>
      </button>
      <button class="burger" id="burger" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="menu"><span></span><span></span><span></span></button>
    </div>
  </header>
`;
const SUBSTACK = 'https://kaatibyuusuf.substack.com/';
const subBox = `<aside class="sub" aria-label="Subscribe by email">
          <p class="sub-t">get new posts in your inbox</p>
          <p class="sub-d">one email when i publish something new. no spam, and you can unsubscribe anytime.</p>
          <a class="pill" href="${SUBSTACK}" target="_blank" rel="noopener">Subscribe by email</a>
        </aside>`;
const foot = rel => `
  <footer class="foot"><div class="wrap"><span class="ok">All systems normal</span><span><kbd>T</kbd> theme</span><span>© ${new Date().getFullYear()} Abdulsamad Yusuf</span></div></footer>
  <script src="${rel}script.js"></script>
  <script>
  (function () {
    var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function soundOn() { try { return localStorage.getItem('booksound') === 'on'; } catch (e) { return false; } }
    var sfx;
    function makeWav() {
      var sr = 22050, n = Math.floor(sr * 0.34), buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
      function w(o, t) { for (var i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); }
      w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
      v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
      var a = 0, b = 0;
      for (var i = 0; i < n; i++) {
        var t = i / n, env = Math.pow(Math.sin(Math.PI * Math.pow(t, 0.6)), 2), r = Math.random() * 2 - 1;
        a += 0.35 * (r - a); b += 0.05 * (a - b);
        v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, (a - b) * env * 0.9)) * 32767, true);
      }
      return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
    }
    window.bookPaper = function () {
      if (!soundOn()) return;
      try {
        if (!sfx) { sfx = new Audio(makeWav()); sfx.preload = 'auto'; }
        sfx.currentTime = 0;
        var pr = sfx.play(); if (pr && pr.catch) pr.catch(function () {});
      } catch (e) {}
    };
    var main = document.getElementById('main');
    if (!main) return;
    if (!calm) main.classList.add('turn-in');
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a.row, .crumb a, .post-nav a');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      var url = a.getAttribute('href');
      if (!url || /^(https?:|mailto:|#)/.test(url)) return;
      window.bookPaper();
      if (calm) return;
      e.preventDefault();
      main.classList.remove('turn-in'); main.classList.add('turn-out');
      setTimeout(function () { location.href = a.href; }, 460);
    });
    window.addEventListener('pageshow', function (e) { if (e.persisted) { main.classList.remove('turn-out'); } });
  })();
  (function () {
    var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function get(k) { try { var v = parseFloat(localStorage.getItem('bm:' + k)); return isNaN(v) ? 0 : v; } catch (e) { return 0; } }
    function set(k, v) { try { if (v === null) localStorage.removeItem('bm:' + k); else localStorage.setItem('bm:' + k, String(v)); } catch (e) {} }
    var rows = document.querySelectorAll('.rows li[data-slug]');
    for (var i = 0; i < rows.length; i++) {
      var f = get(rows[i].getAttribute('data-slug')), t = rows[i].querySelector('.row-title');
      if (t && f > 0.05 && f < 0.97) { var c = document.createElement('span'); c.className = 'cont'; c.textContent = 'continue · ' + Math.round(f * 100) + '%'; t.appendChild(c); }
    }
    var art = document.querySelector('article[data-slug]');
    if (!art) return;
    var bqs = art.querySelectorAll('.post-body blockquote');
    for (var k = 0; k < bqs.length; k++) {
      var ps = bqs[k].querySelectorAll('p'), lp = ps[ps.length - 1];
      if (!lp) continue;
      var m = lp.innerHTML.match(/\\s*\\((\\d{1,3}:\\d{1,3}(?:[-–]\\d{1,3})?)\\)\\s*$/);
      if (m) { lp.innerHTML = lp.innerHTML.slice(0, m.index); var ref = document.createElement('span'); ref.className = 'vref'; ref.textContent = m[1]; bqs[k].appendChild(ref); }
    }
    var slug = art.getAttribute('data-slug'), body = art.querySelector('.post-body'), meta = art.querySelector('.meta');
    if (!body) return;
    var hs = body.querySelectorAll('h2, h3');
    if (hs.length >= 3) {
      var nav = document.createElement('nav'), ol = '', used = {};
      nav.className = 'toc'; nav.setAttribute('aria-label', 'Contents');
      for (var j = 0; j < hs.length; j++) {
        var id = (hs[j].textContent || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'part';
        if (used[id]) id += '-' + (++used[id]); else used[id] = 1;
        hs[j].id = id;
        ol += '<li><a href="#' + id + '">' + hs[j].innerHTML + '</a></li>';
      }
      nav.innerHTML = '<p class="toc-h">contents</p><ol>' + ol + '</ol>';
      body.parentNode.insertBefore(nav, body);
    }
    var bar = document.createElement('div');
    bar.className = 'read-bar'; bar.setAttribute('aria-hidden', 'true'); document.body.appendChild(bar);
    function geo() { var top = body.getBoundingClientRect().top + window.scrollY; return { top: top, len: Math.max(1, body.offsetHeight - window.innerHeight) }; }
    function frac() { var g = geo(); return Math.min(1, Math.max(0, (window.scrollY - g.top) / g.len)); }
    var timer;
    function onScroll() {
      var f = frac(); bar.style.width = (f * 100) + '%';
      clearTimeout(timer);
      timer = setTimeout(function () { if (f > 0.97) set(slug, null); else if (f > 0.03) { set(slug, f.toFixed(3)); try { localStorage.setItem('bmlast', slug); } catch (e) {} } }, 400);
    }
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
    var f0 = get(slug);
    if (f0 > 0.05 && f0 < 0.97 && meta) {
      var r = document.createElement('p');
      r.className = 'resume';
      r.innerHTML = '<button type="button" class="rs-go">continue where you left off · ' + Math.round(f0 * 100) + '%</button><button type="button" class="rs-no">start over</button>';
      meta.parentNode.insertBefore(r, meta.nextSibling);
      var smooth = calm ? 'auto' : 'smooth';
      r.querySelector('.rs-go').addEventListener('click', function () { var g = geo(); window.scrollTo({ top: g.top + f0 * g.len, behavior: smooth }); r.remove(); });
      r.querySelector('.rs-no').addEventListener('click', function () { set(slug, null); r.remove(); });
    }
  })();
  (function () {
    var art = document.querySelector('article[data-slug]');
    if (!art) return;
    var body = art.querySelector('.post-body'), slug = art.getAttribute('data-slug'), h1 = art.querySelector('h1'), meta = art.querySelector('.meta');
    if (!body) return;
    var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var url = '${SITE}/blog/' + slug + '.html', title = h1 ? h1.textContent : '';
    function tail() { return '\\n— ' + title + ', kaatib yusuf\\n' + url; }
    function copy(txt, done) {
      function fb() {
        var t = document.createElement('textarea'); t.value = txt; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
        document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (e) {} t.remove(); done();
      }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, fb); else fb();
    }
    function verseText(bq) {
      var ar = bq.querySelector('.ar'), p = bq.querySelector('p'), r = bq.querySelector('.vref');
      return (ar ? ar.textContent + '\\n' : '') + (p ? p.textContent.trim() : '') + (r ? '\\n' + r.textContent : '') + '\\n' + url;
    }
    var frs = art.querySelectorAll('.fn a');
    for (var u = 0; u < frs.length; u++) {
      var li = document.querySelector(frs[u].getAttribute('href'));
      if (li) { var c2 = li.cloneNode(true), bk = c2.querySelector('.fnback'); if (bk) bk.remove(); frs[u].title = c2.textContent.replace(/\\s+/g, ' ').trim(); }
    }
    var vs = body.querySelectorAll('blockquote.verse');
    for (var i = 0; i < vs.length; i++) {
      (function (bq) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'vcopy'; b.textContent = 'copy verse';
        b.addEventListener('click', function () { copy(verseText(bq), function () { b.textContent = 'copied'; setTimeout(function () { b.textContent = 'copy verse'; }, 1400); }); });
        bq.appendChild(b);
      })(vs[i]);
    }
    var qb = document.createElement('button'); qb.type = 'button'; qb.className = 'qcopy'; qb.textContent = 'copy quote'; qb.hidden = true; document.body.appendChild(qb);
    var qt, coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    function current() {
      var s = window.getSelection(); if (!s || s.isCollapsed || !s.rangeCount) return null;
      var r = s.getRangeAt(0); if (!body.contains(r.commonAncestorContainer)) return null;
      var dv = document.createElement('div'); dv.appendChild(r.cloneContents()); var fns = dv.querySelectorAll('.fn'); for (var q = 0; q < fns.length; q++) fns[q].remove(); var t = dv.textContent.replace(/\\s+/g, ' ').trim(); if (t.length < 12) return null;
      var n = r.commonAncestorContainer; n = n.nodeType === 1 ? n : n.parentNode;
      var bq = n.closest ? n.closest('blockquote.verse') : null;
      return { r: r, text: bq ? verseText(bq) : '\\u201c' + t + '\\u201d' + tail() };
    }
    document.addEventListener('selectionchange', function () {
      clearTimeout(qt);
      qt = setTimeout(function () {
        var c = current();
        if (!c) { qb.hidden = true; return; }
        var rc = c.r.getBoundingClientRect();
        qb.hidden = false; qb.textContent = 'copy quote'; qb._text = c.text;
        qb.style.top = (window.scrollY + rc.bottom + (coarse ? 34 : 8)) + 'px';
        qb.style.left = (window.scrollX + Math.max(8, Math.min(rc.left, window.innerWidth - 120))) + 'px';
      }, 180);
    });
    qb.addEventListener('mousedown', function (e) { e.preventDefault(); });
    qb.addEventListener('click', function () { copy(qb._text || '', function () { qb.textContent = 'copied'; setTimeout(function () { qb.hidden = true; }, 1000); }); });

    var nav = art.querySelector('.post-nav');
    if (nav) {
      document.addEventListener('keydown', function (e) {
        if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
        var t = e.target; if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
        var a = e.key === 'ArrowLeft' ? nav.querySelector('a:not(.r)') : e.key === 'ArrowRight' ? nav.querySelector('a.r') : null;
        if (a) a.click();
      });
      var sx, sy, st;
      art.addEventListener('touchstart', function (e) {
        var t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = Date.now();
        if (e.touches.length > 1 || (e.target.closest && e.target.closest('pre, table, input, textarea, .qcopy, .vcopy'))) st = 0;
      }, { passive: true });
      art.addEventListener('touchend', function (e) {
        if (!st || Date.now() - st > 600) return;
        var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
        if (Math.abs(dx) < 110 || Math.abs(dy) > 45 || Math.abs(dx) < Math.abs(dy) * 3) return;
        var s = window.getSelection(); if (s && !s.isCollapsed) return;
        var a = dx > 0 ? nav.querySelector('a:not(.r)') : nav.querySelector('a.r');
        if (a) a.click();
      }, { passive: true });
    }

    var ss = window.speechSynthesis;
    if (ss && window.SpeechSynthesisUtterance && meta) {
      var bar = document.createElement('p'); bar.className = 'listen';
      bar.innerHTML = '<button type="button" class="ls-go">listen</button><button type="button" class="ls-pa" hidden>pause</button><button type="button" class="ls-st" hidden>stop</button>';
      var after = art.querySelector('.resume') || meta; after.parentNode.insertBefore(bar, after.nextSibling);
      var go = bar.querySelector('.ls-go'), pa = bar.querySelector('.ls-pa'), sp = bar.querySelector('.ls-st'), token = 0, cur = null;
      function chunks(text) {
        var parts = text.match(/[^.!?;:]+[.!?;:]+[\\"')\\]]*\\s*|[^.!?;:]+$/g) || [text], out = [], buf = '';
        for (var i = 0; i < parts.length; i++) {
          if ((buf + parts[i]).length > 200 && buf) { out.push(buf); buf = ''; }
          buf += parts[i];
        }
        if (buf.trim()) out.push(buf);
        return out;
      }
      function items() {
        var list = [], els = body.querySelectorAll('p, h2, h3, li');
        if (title) list.push({ el: null, text: title + '.' });
        for (var i = 0; i < els.length; i++) {
          var e = els[i];
          if (e.closest('.sources, .toc, .listen, .resume') || e.querySelector('p') || e.classList.contains('vref')) continue;
          var cl = e.cloneNode(true), fq = cl.querySelectorAll('.fn'); for (var z = 0; z < fq.length; z++) fq[z].remove(); var t = cl.textContent.replace(/\\s+/g, ' ').trim(); if (t) list.push({ el: e, text: t });
        }
        return list;
      }
      function ui(on) { bar.classList.toggle('on', on); go.hidden = on; pa.hidden = !on; sp.hidden = !on; pa.textContent = 'pause'; }
      function clear() { if (cur) { cur.classList.remove('speaking'); cur = null; } }
      function halt() { token++; try { ss.cancel(); } catch (e) {} clear(); ui(false); }
      go.addEventListener('click', function () {
        var list = items(), my = ++token, n = 0, k = 0, cs = [];
        try { ss.cancel(); } catch (e) {}
        ui(true);
        function next() {
          if (my !== token) return;
          if (k >= cs.length) {
            n++;
            if (n >= list.length) { halt(); return; }
            clear(); var it = list[n]; cs = chunks(it.text); k = 0;
            if (it.el) { cur = it.el; cur.classList.add('speaking'); var r = cur.getBoundingClientRect(); if (r.top < 60 || r.bottom > window.innerHeight - 60) cur.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); }
          }
          var u = new SpeechSynthesisUtterance(cs[k++]); u.lang = document.documentElement.lang || 'en'; u.rate = 0.95;
          u.onend = next; u.onerror = function () { if (my === token) halt(); };
          ss.speak(u);
        }
        cs = chunks(list[0].text); k = 0; n = 0; next();
      });
      pa.addEventListener('click', function () {
        if (ss.paused) { ss.resume(); pa.textContent = 'pause'; } else { ss.pause(); pa.textContent = 'resume'; }
      });
      sp.addEventListener('click', halt);
      window.addEventListener('pagehide', function () { try { ss.cancel(); } catch (e) {} });
    }
  })();
  </script>
</body>
</html>
`;

let TOPICS = {};
try { TOPICS = JSON.parse(fs.readFileSync(path.join(__dirname, 'topics.json'), 'utf8')); } catch (e) {}
let VERSES = {};
try { VERSES = JSON.parse(fs.readFileSync(path.join(__dirname, 'verses.json'), 'utf8')); } catch (e) {}
const HMONTHS = ['Muḥarram', 'Ṣafar', "Rabī' al-Awwal", "Rabī' al-Ākhir", 'Jumādā al-Ūlā', 'Jumādā al-Ākhirah', 'Rajab', "Sha'bān", 'Ramaḍān', 'Shawwāl', "Dhū al-Qa'dah", 'Dhū al-Ḥijjah'];
const hijri = d => {
  try {
    const o = {};
    new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' }).formatToParts(new Date(d + 'T12:00:00Z')).forEach(x => { o[x.type] = x.value; });
    return o.day && o.month && o.year ? o.day + ' ' + HMONTHS[parseInt(o.month, 10) - 1] + ' ' + o.year + ' AH' : '';
  } catch (e) { return ''; }
};
const enhance = html => html
  .replace(/<blockquote><p>([\s\S]*?)\s*\((\d{1,3}:\d{1,3})\)<\/p><\/blockquote>/g, (m, q, ref) => VERSES[ref]
    ? '<blockquote class="verse"><span class="ar" lang="ar" dir="rtl">' + VERSES[ref].ar + '</span><p>' + q + '</p><span class="vref">' + VERSES[ref].n + ' · ' + ref + '</span></blockquote>'
    : m)
  .replace(/(<h([234])>sources<\/h\2>[\s\S]*)$/, '<section class="sources">$1</section>')
  .replace(/^[\s\S]*$/, m => /<h2[ >]/.test(m) ? m : m.replace(/<h3>/g, '<h2 class="sh">').replace(/<\/h3>/g, '</h2>').replace(/<h4>/g, '<h3 class="sh">').replace(/<\/h4>/g, '</h3>'));
fs.mkdirSync(POSTS, { recursive: true });
const posts = fs.readdirSync(POSTS).filter(f => f.endsWith('.md')).map(f => parse(f)).filter(p => !p.draft).sort((a, b) => b.date.localeCompare(a.date));
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });

const list = posts.length ? '<ul class="rows">' + posts.map((p, i) => `
          <li${i === 0 && (Date.now() - new Date(p.date + 'T00:00:00Z')) < 14 * 864e5 ? ' class="fresh"' : ''} data-slug="${p.slug}" data-topic="${esc(TOPICS[p.slug] || '')}"><a class="row" href="${p.slug}.html"><span class="row-title">${esc(p.title)}</span>${p.summary ? '<span class="row-desc">' + esc(p.summary) + '</span>' : ''}<span class="row-tags">${fmt(p.date)} · ${p.mins} min read${TOPICS[p.slug] ? ' · ' + esc(TOPICS[p.slug]) : ''}</span></a></li>`).join('') + '\n        </ul>' : '<p class="prose">No posts yet. Check back soon.</p>';
fs.writeFileSync(path.join(OUT, 'index.html'), head('Blog · Abdulsamad Yusuf', 'Notes on building software, learning and faith by Abdulsamad Yusuf (Kaatib Yusuf).', '../') + `
  <main id="main">
    <section class="block blog-top">
      <div class="wrap">
        <h1 class="sr-only">blog</h1>
        <div class="book fc" id="book">
          <div class="book-stack" id="bookStack">
            <button class="book-cover" id="bookCover" type="button" aria-label="Open the blog">
              <img class="fc-img" src="../img/blog-cover.jpg" alt="" width="680" height="451"><span class="fc-tint"></span>
              <span class="bc-spine"></span>
              <span class="bc-frame">
                <span class="bc-top">notes on building software, learning and faith</span>
                <span class="bc-mid"><span class="bc-t">~/blog</span><span class="bc-by">kaatib yusuf</span></span>
                <span class="bc-open">${posts.length} ${posts.length === 1 ? 'post' : 'posts'} · tap to open</span>
              </span>
              <span class="bc-rib"></span>
            </button>
          </div>
          <button class="book-snd" id="bookSnd" type="button" aria-label="Page sound" aria-pressed="false">sound: off</button>
          <div class="book-inner" id="bookInner">
            <span class="bi-rib" aria-hidden="true"></span>
            <p class="page-h" aria-hidden="true">~/blog</p>
            <p class="prose">Notes on building software, learning and faith.</p>
            ${subBox}
            <div class="finder" role="search">
              <input class="srch" id="srch" type="search" placeholder="find a post" aria-label="Find a post" autocomplete="off">
              <div class="chips" id="chips" role="group" aria-label="Topics"><button type="button" class="chip on" aria-pressed="true" data-t="">all</button>${[...new Set(posts.map(p => TOPICS[p.slug]).filter(Boolean))].sort().map(t => `<button type="button" class="chip" aria-pressed="false" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>
              <p class="nomatch" id="nomatch" role="status" hidden>nothing matches that</p>
            </div>
            ${list}
          </div>
        </div>
      </div>
    </section>
  </main>
  <script>
  (function () {
    var b = document.getElementById('book'), st = document.getElementById('bookStack'), c = document.getElementById('bookCover'), sn = document.getElementById('bookSnd');
    if (!b || !c) return;
    function sync() { var on = false; try { on = localStorage.getItem('booksound') === 'on'; } catch (e) {} sn.textContent = 'sound: ' + (on ? 'on' : 'off'); sn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
    sync();
    sn.addEventListener('click', function () {
      var on = false; try { on = localStorage.getItem('booksound') === 'on'; localStorage.setItem('booksound', on ? 'off' : 'on'); } catch (e) {}
      sync(); if (!on && window.bookPaper) window.bookPaper();
    });
    var q = document.getElementById('srch'), chips = document.getElementById('chips'), nm = document.getElementById('nomatch'), topic = '';
    function filt() {
      var v = q.value.toLowerCase().trim(), lis = document.querySelectorAll('.rows li'), n = 0;
      for (var i = 0; i < lis.length; i++) {
        var ok = (!topic || lis[i].getAttribute('data-topic') === topic) && (!v || lis[i].textContent.toLowerCase().indexOf(v) > -1);
        lis[i].style.display = ok ? '' : 'none'; if (ok) n++;
      }
      nm.hidden = n > 0;
    }
    q.addEventListener('input', filt);
    chips.addEventListener('click', function (e) {
      var t = e.target.getAttribute && e.target.getAttribute('data-t');
      if (t === null || t === undefined) return;
      topic = t; var bs = chips.querySelectorAll('.chip');
      for (var i = 0; i < bs.length; i++) { bs[i].classList.toggle('on', bs[i] === e.target); bs[i].setAttribute('aria-pressed', bs[i] === e.target ? 'true' : 'false'); }
      filt();
    });
    c.addEventListener('click', function (e) {
      if (window.bookPaper) window.bookPaper();
      b.classList.add('open');
      var kb = e && e.detail === 0;
      setTimeout(function () { st.style.display = 'none'; if (kb) { var bi = document.getElementById('bookInner'); bi.setAttribute('tabindex', '-1'); bi.focus({ preventScroll: true }); } }, 1200);
    });
    window.addEventListener('pageshow', function (e) {
      if (e.persisted) { b.classList.remove('open'); st.style.display = ''; }
    });
  })();
  </script>` + foot('../'));

posts.forEach((p, i) => {
  const next = posts[i - 1], prev = posts[i + 1];
  fs.writeFileSync(path.join(OUT, p.slug + '.html'), head(p.title + ' · Abdulsamad Yusuf', p.summary || p.title, '../') + `
  <main id="main">
    <article class="block blog-top" data-slug="${p.slug}">
      <div class="wrap post bp">
       <div class="paper">
        <span class="bi-rib" aria-hidden="true"></span>
        <p class="crumb"><a href="index.html">~/blog</a></p>
        <h1 class="post-h">${esc(p.title)}</h1>
        <p class="meta">${fmt(p.date)}${hijri(p.date) ? ' · ' + hijri(p.date) : ''} · ${p.mins} min read</p>
        <div class="post-body">
${enhance(p.html)}
        </div>
        ${subBox}
        <nav class="post-nav" aria-label="More posts">
          ${prev ? `<a href="${prev.slug}.html"><span class="muted">Older</span>${esc(prev.title)}</a>` : '<span></span>'}
          ${next ? `<a class="r" href="${next.slug}.html"><span class="muted">Newer</span>${esc(next.title)}</a>` : '<span></span>'}
        </nav>
       </div>
      </div>
    </article>
  </main>` + foot('../'));
});

fs.writeFileSync(path.join(OUT, 'feed.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>Abdulsamad Yusuf</title><link>${SITE}/blog/index.html</link><description>Notes on building software, learning and faith.</description>
${posts.map(p => `<item><title>${esc(p.title)}</title><link>${SITE}/blog/${p.slug}.html</link><guid>${SITE}/blog/${p.slug}.html</guid><pubDate>${new Date(p.date + 'T08:00:00Z').toUTCString()}</pubDate><description>${esc(p.summary)}</description></item>`).join('\n')}
</channel></rss>
`);
console.log('Built ' + posts.length + ' post' + (posts.length === 1 ? '' : 's') + ' into blog/');

/* ---- collections: entries/<group>/*.md  ->  collections.html + collections/<group>/<slug>.html ---- */
const ENTRIES = path.join(ROOT, 'entries'), CDIR = path.join(ROOT, 'collections');
const GROUPS = [
  { id: 'poems', name: 'Poems', note: 'Verse, one poem to an entry.', verse: true },
  { id: 'stories', name: 'Short stories', note: 'Fiction and parables.' },
  { id: 'talks', name: 'Talks and khutbahs', note: 'Notes and texts from talks, webinars and khutbahs.' }
];
const verseHtml = src => src.replace(/\r\n/g, '\n').split(/\n\s*\n/).filter(b => b.trim()).map(b => '<p class="verse">' + b.split('\n').map(l => inline(l.trimEnd())).join('<br>\n') + '</p>').join('\n');
fs.rmSync(CDIR, { recursive: true, force: true });
const gdata = GROUPS.map(g => {
  const dir = path.join(ENTRIES, g.id);
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.md') && !f.startsWith('_')).sort() : [];
  const items = files.map(f => {
    const e = parse(f, dir); const raw = fs.readFileSync(path.join(dir, f), 'utf8');
    if (g.verse) { const b = raw.replace(/^﻿/, '').replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, ''); e.html = verseHtml(b); }
    if (!/^title:/m.test(raw)) { const w = raw.replace(/^---[\s\S]*?---\s*/, '').split(/\s+/).filter(Boolean); e.title = w.slice(0, 6).join(' ') + (w.length > 6 ? '…' : ''); }
    return e;
  }).filter(e => !e.draft);
  return Object.assign({}, g, { items });
});
const withItems = gdata.filter(g => g.items.length);
gdata.forEach(g => g.items.forEach((e, i) => {
  fs.mkdirSync(path.join(CDIR, g.id), { recursive: true });
  const prev = g.items[i - 1], next = g.items[i + 1];
  fs.writeFileSync(path.join(CDIR, g.id, e.slug + '.html'), head(e.title + ' · Abdulsamad Yusuf', e.summary || e.title, '../../') + `
  <main id="main">
    <article class="block blog-top">
      <div class="wrap post entry">
        <p class="crumb"><a href="../../collections.html#${g.id}">~/collections</a> / ${esc(g.name.toLowerCase())}</p>
        <h1 class="post-h">${esc(e.title)}</h1>
        <div class="post-body">
${g.verse ? e.html : enhance(e.html)}
        </div>
        <nav class="post-nav" aria-label="More in ${esc(g.name)}">
          ${prev ? `<a href="${prev.slug}.html"><span class="muted">Previous</span>${esc(prev.title)}</a>` : '<span></span>'}
          ${next ? `<a class="r" href="${next.slug}.html"><span class="muted">Next</span>${esc(next.title)}</a>` : '<span></span>'}
        </nav>
      </div>
    </article>
  </main>` + foot('../../'));
}));
fs.writeFileSync(path.join(ROOT, 'collections.html'), head('Collections · Abdulsamad Yusuf', 'Poems, short stories, talks and khutbahs by Abdulsamad Yusuf (Kaatib Yusuf).', '') + `
  <main id="main">
    <section class="block blog-top">
      <div class="wrap">
        <h1 class="sr-only">collections</h1>
        <div class="book nored fc" id="book">
          <div class="book-stack" id="bookStack">
            <button class="book-cover" id="bookCover" type="button" aria-label="Open the collections">
              <img class="fc-img" src="img/collections-cover.jpg" alt="" width="447" height="447"><span class="fc-tint"></span>
              <span class="bc-spine"></span>
              <span class="bc-frame">
                <span class="bc-top">poems, short stories, talks and khutbahs</span>
                <span class="bc-mid"><span class="bc-t">~/collections</span><span class="bc-by">kaatib yusuf</span></span>
                <span class="bc-open">${gdata.length} shelves · tap to open</span>
              </span>
              <span class="bc-rib"></span>
            </button>
          </div>
          <button class="book-snd" id="bookSnd" type="button" aria-label="Page sound" aria-pressed="false">sound: off</button>
          <div class="book-inner" id="bookInner">
            <span class="bi-rib" aria-hidden="true"></span>
            <p class="crumb" style="padding-left:28px"><a href="index.html">~/home</a></p>
            <p class="page-h" aria-hidden="true">~/collections</p>
            <p class="prose">Smaller pieces that sit beside the blog, grouped by kind.</p>
${gdata.map(g => `            <h2 class="shelf-h" id="${g.id}">${esc(g.name)}</h2>
` + (g.items.length ? '            <ul class="rows">' + g.items.map(e => `
              <li><a class="row" href="collections/${g.id}/${e.slug}.html"><span class="row-title">${esc(e.title)}</span>${e.summary ? '<span class="row-desc">' + esc(e.summary) + '</span>' : ''}</a></li>`).join('') + '\n            </ul>' : `            <p class="prose muted">${esc(g.note)} The first entries are coming.</p>`)).join('\n')}
          </div>
        </div>
      </div>
    </section>
  </main>
  <script>
  (function () {
    var b = document.getElementById('book'), st = document.getElementById('bookStack'), c = document.getElementById('bookCover'), sn = document.getElementById('bookSnd');
    if (!b || !c) return;
    function sync() { var on = false; try { on = localStorage.getItem('booksound') === 'on'; } catch (e) {} sn.textContent = 'sound: ' + (on ? 'on' : 'off'); sn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
    sync();
    sn.addEventListener('click', function () {
      var on = false; try { on = localStorage.getItem('booksound') === 'on'; localStorage.setItem('booksound', on ? 'off' : 'on'); } catch (e) {}
      sync(); if (!on && window.bookPaper) window.bookPaper();
    });
    c.addEventListener('click', function (e) {
      if (window.bookPaper) window.bookPaper();
      b.classList.add('open');
      var kb = e && e.detail === 0;
      setTimeout(function () { st.style.display = 'none'; if (kb) { var bi = document.getElementById('bookInner'); bi.setAttribute('tabindex', '-1'); bi.focus({ preventScroll: true }); } }, 1200);
    });
    window.addEventListener('pageshow', function (e) {
      if (e.persisted) { b.classList.remove('open'); st.style.display = ''; }
    });
  })();
  </script>` + foot(''));
console.log('Collections: ' + gdata.map(g => g.id + ' ' + g.items.length).join(', '));

// Projects page (all projects, opens like the blog) and the two featured on the homepage
const PROJ = JSON.parse(fs.readFileSync(path.join(__dirname, 'projects.json'), 'utf8'));
const pli = p => `
          <li>
            <a class="row" href="${p.href}"${p.ext ? ' target="_blank" rel="noopener"' : ''}>
              <span class="row-title">${esc(p.title)}</span>
              <span class="row-code"><span class="cl cmd"><span class="ck">$</span><span class="cv">${p.slug} --about</span></span>${p.lines.map(l => `<span class="cl"><span class="ck">${esc(l[0])}</span><span class="cv">${esc(l[1])}</span></span>`).join('')}</span>
              <span class="row-tags">${esc(p.tags)}</span>
            </a>${p.more ? `
            <p class="row-more"><a href="${p.more.href}" target="_blank" rel="noopener">${esc(p.more.text)}</a></p>` : ''}
          </li>`;
fs.writeFileSync(path.join(ROOT, 'projects.html'), head('Projects · Abdulsamad Yusuf', 'Software and communities built by Abdulsamad Yusuf: Sual, Himaayah Schools, Haaris, One Growth, Nuur, Himaayah Foods and Baytul Wisaal.', '') + `
  <main id="main">
    <section class="block blog-top">
      <div class="wrap">
        <h1 class="sr-only">projects</h1>
        <div class="book nored fc" id="book">
          <div class="book-stack" id="bookStack">
            <button class="book-cover" id="bookCover" type="button" aria-label="Open the projects">
              <img class="fc-img" src="img/projects-cover.jpg" alt="" width="678" height="452"><span class="fc-tint"></span>
              <span class="bc-spine"></span>
              <span class="bc-frame">
                <span class="bc-top">things i have built and run</span>
                <span class="bc-mid"><span class="bc-t">~/projects</span><span class="bc-by">abdulsamad yusuf</span></span>
                <span class="bc-open">${PROJ.length} projects · tap to open</span>
              </span>
              <span class="bc-rib"></span>
            </button>
          </div>
          <button class="book-snd" id="bookSnd" type="button" aria-label="Page sound" aria-pressed="false">sound: off</button>
          <div class="book-inner" id="bookInner">
            <span class="bi-rib" aria-hidden="true"></span>
            <p class="crumb" style="padding-left:28px"><a href="index.html">~/home</a></p>
            <p class="page-h" aria-hidden="true">~/projects</p>
            <p class="prose">Software and communities I have built and run.</p>
            <ul class="rows">${PROJ.map(pli).join('')}
            </ul>
          </div>
        </div>
      </div>
    </section>
  </main>
  <script>
  (function () {
    var b = document.getElementById('book'), st = document.getElementById('bookStack'), c = document.getElementById('bookCover'), sn = document.getElementById('bookSnd');
    if (!b || !c) return;
    function sync() { var on = false; try { on = localStorage.getItem('booksound') === 'on'; } catch (e) {} sn.textContent = 'sound: ' + (on ? 'on' : 'off'); sn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
    sync();
    sn.addEventListener('click', function () {
      var on = false; try { on = localStorage.getItem('booksound') === 'on'; localStorage.setItem('booksound', on ? 'off' : 'on'); } catch (e) {}
      sync(); if (!on && window.bookPaper) window.bookPaper();
    });
    c.addEventListener('click', function (e) {
      if (window.bookPaper) window.bookPaper();
      b.classList.add('open');
      var kb = e && e.detail === 0;
      setTimeout(function () { st.style.display = 'none'; if (kb) { var bi = document.getElementById('bookInner'); bi.setAttribute('tabindex', '-1'); bi.focus({ preventScroll: true }); } }, 1200);
    });
    window.addEventListener('pageshow', function (e) {
      if (e.persisted) { b.classList.remove('open'); st.style.display = ''; }
    });
  })();
  </script>` + foot(''));
{
  const idx = path.join(__dirname, 'index.html');
  if (fs.existsSync(idx)) {
    const feat = PROJ.filter(p => p.featured);
    const block = '<!--projects--><ul class="rows">' + feat.map(pli).join('') + '\n        </ul>\n        <p class="actions home-more"><a class="pill" href="projects.html">View more projects</a></p><!--/projects-->';
    const h = fs.readFileSync(idx, 'utf8');
    const out = h.replace(/<!--projects-->[\s\S]*?<!--\/projects-->/, () => block);
    if (out !== h) fs.writeFileSync(idx, out);
  }
}

// Papers page (opens like the blog) and the one featured paper on the homepage
const PAPERS = JSON.parse(fs.readFileSync(path.join(__dirname, 'papers.json'), 'utf8'));
const apli = p => `
          <li>
            ${p.html}
          </li>`;
fs.writeFileSync(path.join(ROOT, 'papers.html'), head('Papers · Abdulsamad Yusuf', 'Papers written and published by Abdulsamad Yusuf, each with a short note on what it argues.', '') + `
  <main id="main">
    <section class="block blog-top">
      <div class="wrap">
        <h1 class="sr-only">papers</h1>
        <div class="book nored fc" id="book">
          <div class="book-stack" id="bookStack">
            <button class="book-cover" id="bookCover" type="button" aria-label="Open the papers">
              <img class="fc-img" src="img/papers-cover.jpg" alt="" width="678" height="452"><span class="fc-tint"></span>
              <span class="bc-spine"></span>
              <span class="bc-frame">
                <span class="bc-top">papers i have written and published</span>
                <span class="bc-mid"><span class="bc-t">~/papers</span><span class="bc-by">abdulsamad yusuf</span></span>
                <span class="bc-open">${PAPERS.length} papers · tap to open</span>
              </span>
              <span class="bc-rib"></span>
            </button>
          </div>
          <button class="book-snd" id="bookSnd" type="button" aria-label="Page sound" aria-pressed="false">sound: off</button>
          <div class="book-inner" id="bookInner">
            <span class="bi-rib" aria-hidden="true"></span>
            <p class="crumb" style="padding-left:28px"><a href="index.html">~/home</a></p>
            <p class="page-h" aria-hidden="true">~/papers</p>
            <p class="prose">Papers I have written and published. Each one has a short note on what it argues.</p>
            <ul class="rows">${PAPERS.map(apli).join('')}
            </ul>
            <p class="actions" style="padding-left:28px;margin-top:32px"><a class="pill" href="https://miva.academia.edu/AbdulsamadYusuf" target="_blank" rel="noopener">All papers on Academia</a></p>
          </div>
        </div>
      </div>
    </section>
  </main>
  <script>
  (function () {
    var b = document.getElementById('book'), st = document.getElementById('bookStack'), c = document.getElementById('bookCover'), sn = document.getElementById('bookSnd');
    if (!b || !c) return;
    function sync() { var on = false; try { on = localStorage.getItem('booksound') === 'on'; } catch (e) {} sn.textContent = 'sound: ' + (on ? 'on' : 'off'); sn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
    sync();
    sn.addEventListener('click', function () {
      var on = false; try { on = localStorage.getItem('booksound') === 'on'; localStorage.setItem('booksound', on ? 'off' : 'on'); } catch (e) {}
      sync(); if (!on && window.bookPaper) window.bookPaper();
    });
    c.addEventListener('click', function (e) {
      if (window.bookPaper) window.bookPaper();
      b.classList.add('open');
      var kb = e && e.detail === 0;
      setTimeout(function () { st.style.display = 'none'; if (kb) { var bi = document.getElementById('bookInner'); bi.setAttribute('tabindex', '-1'); bi.focus({ preventScroll: true }); } }, 1200);
    });
    window.addEventListener('pageshow', function (e) {
      if (e.persisted) { b.classList.remove('open'); st.style.display = ''; }
    });
  })();
  </script>` + foot(''));
{
  const idx = path.join(__dirname, 'index.html');
  if (fs.existsSync(idx)) {
    const block = '<!--papers--><ul class="rows">' + PAPERS.filter(p => p.featured).map(apli).join('') + '\n        </ul>\n        <p class="actions home-more"><a class="pill" href="papers.html">View more papers</a></p><!--/papers-->';
    const h = fs.readFileSync(idx, 'utf8');
    const out = h.replace(/<!--papers-->[\s\S]*?<!--\/papers-->/, () => block);
    if (out !== h) fs.writeFileSync(idx, out);
  }
}

// Nuur project page: opens like the blog (book cover, then pages)
const NUUR = 'https://t.me/NuurGrowthBot', PREMIUM = 'https://selar.com/n7lm256777';
const nrow = (t, d) => `
          <li><div class="row"><span class="row-title">${t}</span><span class="row-desc">${d}</span></div></li>`;
fs.writeFileSync(path.join(ROOT, 'nuur.html'), head('Nuur · Abdulsamad Yusuf', 'Nuur is a Telegram companion for growth seekers: a daily check-in, a streak, goals with deadlines and a weekly review.', '') + `
  <main id="main">
    <section class="block blog-top">
      <div class="wrap">
        <h1 class="sr-only">nuur</h1>
        <div class="book nored fc" id="book">
          <div class="book-stack" id="bookStack">
            <button class="book-cover" id="bookCover" type="button" aria-label="Open the Nuur page">
              <span class="bc-spine"></span>
              <span class="bc-frame">
                <span class="bc-top">a telegram companion for growth seekers</span>
                <span class="bc-mid"><span class="bc-ar" lang="ar" dir="rtl">نور</span><span class="bc-t">~/nuur</span><span class="bc-by">one growth</span></span>
                <span class="bc-open">tap to open</span>
              </span>
              <span class="bc-rib"></span>
            </button>
          </div>
          <button class="book-snd" id="bookSnd" type="button" aria-label="Page sound" aria-pressed="false">sound: off</button>
          <div class="book-inner" id="bookInner">
            <span class="bi-rib" aria-hidden="true"></span>
            <p class="crumb" style="padding-left:28px"><a href="projects.html">~/projects</a></p>
            <p class="page-h" aria-hidden="true">~/nuur</p>
            <p class="prose">A Telegram companion for One Growth members. Each day it asks for one priority and a mood rating, keeps your streak, tracks your goals and sends a review every Friday. It is an automated assistant, not a person.</p>
            <aside class="sub" aria-label="Open Nuur">
              <p class="sub-t">start on Telegram</p>
              <p class="sub-d">Send /start to the bot and answer a few questions. It takes about a minute.</p>
              <a class="pill" href="${NUUR}" target="_blank" rel="noopener">Open Nuur</a>
            </aside>
            <h2 class="shelf-h">free for everyone</h2>
            <ul class="rows plain">${nrow('Daily check-in', 'One priority for the day and a mood rating, answered in a message. Your streak grows with every day you check in.')}${nrow('Goals', 'Track up to three goals, each with a deadline.')}${nrow('Daily prompt and Friday review', 'A short prompt each day, and a review of your week every Friday.')}${nrow('Reminders in your timezone', 'Pick the time that suits you and Nuur reminds you then.')}${nrow('Your data stays yours', 'Export everything you have written, or erase it, with a command. Fix the name Nuur calls you with /name.')}
            </ul>
            <h2 class="shelf-h">premium</h2>
            <ul class="rows plain">${nrow('Seven 30-day programmes', 'Consistency, deep work, routine, reading, clarity, digital detox and skill building. One small task a day for thirty days.')}${nrow('Accountability, challenges and tracking', 'An accountability partner, group challenges, a habit tracker and a monthly report.')}${nrow('Try it first', 'Check in three times and you can start a 7-day trial with /trial. Premium itself is sold on Selar.')}
            </ul>
            <p class="prose" style="margin-top:28px"><a href="${PREMIUM}" target="_blank" rel="noopener">Get premium on Selar</a></p>
            <h2 class="shelf-h">how it is built</h2>
            <ul class="stack"><li>Node</li><li>Telegram Bot API</li><li>Supabase</li><li>Vercel</li><li>GitHub Actions</li></ul>
            <p class="prose" style="margin-top:20px">It runs as serverless functions on Vercel. A scheduled job checks every fifteen minutes who is due a reminder, and the data sits in Supabase.</p>
          </div>
        </div>
      </div>
    </section>
  </main>
  <script>
  (function () {
    var b = document.getElementById('book'), st = document.getElementById('bookStack'), c = document.getElementById('bookCover'), sn = document.getElementById('bookSnd');
    if (!b || !c) return;
    function sync() { var on = false; try { on = localStorage.getItem('booksound') === 'on'; } catch (e) {} sn.textContent = 'sound: ' + (on ? 'on' : 'off'); sn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
    sync();
    sn.addEventListener('click', function () {
      var on = false; try { on = localStorage.getItem('booksound') === 'on'; localStorage.setItem('booksound', on ? 'off' : 'on'); } catch (e) {}
      sync(); if (!on && window.bookPaper) window.bookPaper();
    });
    c.addEventListener('click', function (e) {
      if (window.bookPaper) window.bookPaper();
      b.classList.add('open');
      var kb = e && e.detail === 0;
      setTimeout(function () { st.style.display = 'none'; if (kb) { var bi = document.getElementById('bookInner'); bi.setAttribute('tabindex', '-1'); bi.focus({ preventScroll: true }); } }, 1200);
    });
    window.addEventListener('pageshow', function (e) {
      if (e.persisted) { b.classList.remove('open'); st.style.display = ''; }
    });
  })();
  </script>` + foot(''));

// Keep the "latest post" line on the homepage current
if (posts.length) {
  const idx = path.join(__dirname, 'index.html');
  if (fs.existsSync(idx)) {
    const p = posts[0];
    const titles = {}; posts.forEach(q => { titles[q.slug] = q.title; });
    const line = '<!--latest--><p class="latest">Latest: <a href="blog/' + p.slug + '.html">' + esc(p.title) + '</a> <span class="muted">· ' + fmt(p.date) + '</span><span id="postIdx" hidden data-p="' + esc(JSON.stringify(titles)) + '"></span></p><!--/latest-->';
    const h = fs.readFileSync(idx, 'utf8');
    const out = h.replace(/<!--latest-->[\s\S]*?<!--\/latest-->/, () => line);
    if (out !== h) fs.writeFileSync(idx, out);
  }
}
