// Everything the page needs, in order.  The bar only passes a mark when the thing itself has come.
// A phone that is asked for too much gives up without a word.  So the page writes down how far it has got, and if a visit never reaches the end of loading, the next one asks for less.
(() => {
  const K = 'cat-load', V = (window.VER && window.VER['world.js']) || 'here', put = o => { try { localStorage.setItem(K, JSON.stringify(o)); return JSON.parse(localStorage.getItem(K)).n === o.n; } catch { return false; } }; let was = {}; try { was = JSON.parse(localStorage.getItem(K)) || {}; } catch { } if (was.v !== V) was = {};
  const n = was.n | 0, L = window.LOAD = { easy: Math.min(n, 2), was: was.at || '', at: 'files', done: 0 }, note = bad => { if (!L.done) put({ v: V, n: n + bad, at: L.at }); };
  L.stage = s => { L.at = s; note(document.hidden ? 0 : 1); }; L.ready = () => { L.done = 1; put({ v: V, n }); };
  // the picture was taken away.  While it was still being put together, that means: once more, with less.  True if the page is on its way back
  L.lost = () => { if (document.hidden) return false; const kept = put({ v: V, n: n + 1, at: L.at }); if (L.done || !kept || n > 1) return false; L.done = 1; location.reload(); return true; };
  // to leave early is nobody's fault; to leave after a long wait is
  const left = () => note(performance.now() > 20000 ? 1 : 0); addEventListener('visibilitychange', () => document.hidden ? left() : note(1)); addEventListener('pagehide', left); note(1);
  const say = t => { const p = document.querySelector('#note'); if (p) p.textContent = t; }; if (n) say('Last time he got stuck on the way in, so this time he’s travelling light.' + (L.was ? ' (' + L.was + ')' : ''));
  // A browser that cannot draw him, or takes for ever about it, can still show the film.
  const film = () => { const f = document.querySelector('#film'), v = f && f.querySelector('video'), b = document.querySelector('#see'), k = window.VER && window.VER['film.mp4']; if (!v || !b) return; b.onclick = () => { if (!v.src) v.src = 'film.mp4' + (k ? '?v=' + k : ''); f.classList.add('on'); v.play().catch(() => { }); }; document.querySelector('#unsee').onclick = () => { v.pause(); f.classList.remove('on'); }; };
  window.LOST = why => { clearInterval(window.CREEP); document.body.classList.add('failed'); document.querySelector('#doing').textContent = why; say(L.at === 'files' ? '' : '(' + L.at + ')'); film(); };
  setTimeout(() => { const c = document.body.classList; if (c.contains('ready') || c.contains('failed')) return; c.add('slow'); film(); if (!n) say('This is taking longer than it should. The film plays right away.'); }, 25000);
})();
(() => {
  const L = [['three.js', .05], ['light/house.js', .22], ['light/cat.js', .70], ['world.js', .74]], bar = document.querySelector('#bar i'), word = document.querySelector('#doing'); let at = 0, k = .01;
  const show = () => { bar.style.transform = `scaleX(${k})`; };
  window.CREEP = setInterval(() => { const to = (L[at] || [0, .74])[1], from = at ? L[at - 1][1] : 0; k += (from + (to - from) * .9 - k) * .035; show(); }, 120);
  window.LOADED = f => .74 + .26 * f;
  for (const [src] of L) { const s = document.createElement('script'); s.src = window.VER && window.VER[src] ? src + '?v=' + window.VER[src] : src; s.async = false; s.onload = () => { k = Math.max(k, L[at][1]); at++; show(); }; s.onerror = () => window.LOST('Part of him got lost on the way. Load the page again and he will come.'); document.body.append(s); }
})();
