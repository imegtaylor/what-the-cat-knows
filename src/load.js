// Everything the page needs, in order.  The bar only passes a mark when the thing itself has come.
// A phone that is asked for too much gives up without a word.  So the page writes down how far it has got, and if a visit never reaches the end of loading, the next one asks for less.
(() => {
  const K = 'cat-load', V = (window.VER && window.VER['world.js']) || 'here', put = o => { try { localStorage.setItem(K, JSON.stringify(o)); return JSON.parse(localStorage.getItem(K)).n === o.n; } catch { return false; } }; let was = {}; try { was = JSON.parse(localStorage.getItem(K)) || {}; } catch { } if (was.v !== V) was = {};
  const n = was.n | 0, L = window.LOAD = { easy: Math.min(n, 2), was: was.at || '', at: 'files', up: 0 }; let over = 0;
  // what is written down is always what the next visit should find if this one were to stop dead right now
  const note = bad => { if (!over) put({ v: V, n: n + bad, at: L.at, bad }); };
  L.stage = s => { if (s === L.at) return; L.at = s; note(document.hidden ? 0 : 1); };
  // the picture was taken away.  While it was still being put together, that means: once more, with less.  True if the page is on its way back
  L.lost = () => { if (over) return false; const kept = put({ v: V, n: n + 1, at: L.at, bad: 1 }); over = 1; if (L.up || !kept || n > 1) return false; location.reload(); return true; };
  // it was taken away while nobody was looking, which is how a phone saves its strength
  L.again = () => { note(0); over = 1; location.reload(); };
  // to leave is nobody's fault, unless it was after a long wait for nothing
  const left = () => note(!L.up && performance.now() > 20000 ? 1 : 0); addEventListener('visibilitychange', () => document.hidden ? left() : note(1)); addEventListener('pagehide', left); note(1);
  const say = t => { const p = document.querySelector('#note'); if (p) p.textContent = t; }; if (was.bad) say('Last time he got stuck, so this time he’s travelling light.' + (L.was ? ' (' + L.was + ')' : ''));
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
