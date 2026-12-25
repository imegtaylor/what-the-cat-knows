// Everything the page needs, in order.  The bar only passes a mark when the thing itself has come.
// A browser that cannot draw him can still show the film.
window.LOST = why => {
  clearInterval(window.CREEP); document.body.classList.add('failed'); document.querySelector('#doing').textContent = why; const f = document.querySelector('#film'), v = f && f.querySelector('video'), b = document.querySelector('#see'), k = window.VER && window.VER['film.mp4']; if (!v || !b) return;
  b.onclick = () => { if (!v.src) v.src = 'film.mp4' + (k ? '?v=' + k : ''); f.classList.add('on'); v.play().catch(() => { }); }; document.querySelector('#unsee').onclick = () => { v.pause(); f.classList.remove('on'); };
};
(() => {
  const L = [['three.js', .05], ['light/house.js', .22], ['light/cat.js', .70], ['world.js', .74]], bar = document.querySelector('#bar i'), word = document.querySelector('#doing'); let at = 0, k = .01;
  const show = () => { bar.style.transform = `scaleX(${k})`; };
  window.CREEP = setInterval(() => { const to = (L[at] || [0, .74])[1], from = at ? L[at - 1][1] : 0; k += (from + (to - from) * .9 - k) * .035; show(); }, 120);
  window.LOADED = f => .74 + .26 * f;
  for (const [src] of L) { const s = document.createElement('script'); s.src = window.VER && window.VER[src] ? src + '?v=' + window.VER[src] : src; s.async = false; s.onload = () => { k = Math.max(k, L[at][1]); at++; show(); }; s.onerror = () => window.LOST('Part of him got lost on the way. Load the page again and he will come.'); document.body.append(s); }
})();
