// So that nobody is ever lost: one gold paw on the next thing, a soft dot on whatever is close by, and a word now and then about how it is done.
import { abs, min, max, exp, hypot, clamp } from './lib.js';
import { V3 } from './gfx.js';
const $ = q => document.querySelector(q), fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
const NAME = { tree: 'Into the tree', star: 'Up to the star', top: 'The very top', 'door-village': 'The snow village', 'door-wood': 'The night wood', 'door-under': 'Under the sofa', 'door-city': 'The city of presents', 'back-term': 'Out again' };
/** where to look for the ones he has not found */
export const WHERE = {
  milk: 'A glass, by the fire', soldier: 'Somebody standing very still by the tree', jar: 'Glass, on the little round table', ball: 'Something red, low on the tree', mantel: 'The top of the sofa', train: 'It goes round and round the tree', box: 'Cardboard', window: 'Up on the window seat', sofa: 'On the sofa', laptop: 'Something warm that hums', mouse: 'Small and grey, on the rug', bowl: 'Past the end of the sofa', door: 'The way out', nap: 'Something knitted, by the fire',
  bell: 'At the top of the tower', skaters: 'On the ice', smalltree: 'In the square', window2: 'Somebody has left a light on', starcat: 'Someone is up ahead', log: 'Something fell over', lanterns: 'Somebody has hung them up',
  lostmouse: 'Right at the back', tie: 'Round and stretchy', jigsaw: 'One flat piece of something', coin: 'It shines', bulb: 'Somebody forgot to put it out', dust: 'It is everywhere', pencil: 'Long and green', inside: 'A box with nothing on it', label: 'Somebody wrote on it', numbered: 'A door with a number', ride: 'Loud, and on rails', ribbon: 'It curls at the end',
  rabbit: 'Small footprints', outlights: 'On the fence', snowman: 'Somebody cold', coldman: 'Somebody even colder',
  'cmd-tree': 'Tall and green', 'cmd-home': 'A box', 'cmd-mouse': 'It never sits still', 'cmd-null': 'A hole', 'cmd-top': 'The hot part', 'cmd-tail': 'It goes in a circle' };
const PLACE = { village: 'bell snowman skaters smalltree window2', wood: 'starcat log lanterns', under: 'lostmouse tie jigsaw coin bulb dust pencil', city: 'inside label numbered ride ribbon', yard: 'coldman rabbit outlights', term: 'cmd-tree cmd-home cmd-mouse cmd-null cmd-top cmd-tail' }, IN = Object.fromEntries(Object.entries(PLACE).flatMap(([k, l]) => l.split(' ').map(i => [i, k])));
export const placeOf = id => IN[id] || 'house';
export const TIPS = [
  ['go', fine ? 'Click a spot and he goes there. The gold paw shows what’s next.' : 'Tap a spot and he goes there. The gold paw shows what’s next.'],
  ['look', fine ? 'Drag to look around. Scroll to get closer.' : 'Drag to look around. Pinch to get closer.'],
  ['pet', fine ? 'Click him to pet him.' : 'Tap him to pet him.'],
  ['eyes', 'The eye, top right, shows you what he sees.']];
export class Guide {
  constructor(app) { this.app = app; this.e = $('#next'); this.word = this.e.querySelector('span'); this.tri = this.e.querySelector('b'); this.x = this.y = 0; this.k = 0; this.wait = 1.2; this.done = new Set(); this.tip = null; this.tt = 0; this.gap = 2.2; this.v = V3(); this.w = V3(); const h = $('#dots'); this.dots = Array.from({ length: 5 }, () => { const e = document.createElement('i'); h.append(e); return { e, p: null, k: 0, ok: false, at: 0 }; }); }
  at(p) { return this.w.copy(p.seen ? p.seen() : p.move ? p.move() : p.at); }
  new_(p) { return !p.secret && !p.used && !(p.hidden && p.hidden()); }
  /** the one next thing */
  pick() {
    const A = this.app, a = A.area, M = A.M, l = a.pois || [], by = id => l.find(p => p.id === id), near = q => q.map(p => { const o = this.at(p), d = hypot(o.x - M.p.x, o.y - M.p.y) + .6 * abs(o.z - M.p.z), [X, Y, z] = this.spot(o); return [p, d + (z > .1 && X > 20 && X < innerWidth - 20 && Y > 100 && Y < innerHeight ? 0 : 2.4)]; }).sort((p, q) => p[1] - q[1]);
    if (a.ascii) return l.find(p => p.main && !p.used) || by('back-term'); if (a.veil) return A.lights.has(a.id) ? by('back-' + a.id) : l.find(p => p.main) || by('back-' + a.id); if (by('top')) return a.gave ? null : by('top');
    if (by('star')) { if (A.done) return by('back-hub') || null; if (A.lights.size >= 4) return by('star'); const q = near(l.filter(p => p.w && !A.lights.has(p.w.id))); return this.keep(q); }
    if (!A.done && a.awake) return by('tree'); if (!A.done && a.dark) return null; let q = l.filter(p => this.new_(p) && !A.known.has(p.id)); if (!q.length) q = l.filter(p => this.new_(p)); return this.keep(near(q)); }
  /** the closest, but not a different one with every step he takes */
  keep(q) { if (!q.length) return null; if (this.k < .05) return q[0][0]; const c = q.find(o => o[0] === this.p); return c && q[0][1] > .5 * c[1] - .2 ? c[0] : q[0][0]; }
  /** where on the glass a point is */
  spot(q) { const c = this.app.view.cam, v = this.v.copy(q).applyMatrix4(c.matrixWorldInverse), f = innerHeight / (2 * Math.tan(c.fov * Math.PI / 360)), z = -v.z, b = z < .05; const d = b ? .05 : z; let x = v.x / d * f, y = -v.y / d * f; if (b) { const L = hypot(x, y) || 1; x = x / L * 4e3; y = max(abs(y / L * 4e3), 400); } return [innerWidth / 2 + x, innerHeight / 2 + y, z]; }
  tick(dt) {
    const A = this.app, a = A.area, M = A.M, ek = A.ek, open = $('#list').classList.contains('on'), on = A.mode === 'play' && !A.scene && !A.hold && !A.paging && !A.busy && !A.shot && !open && A.charm.c < .25; if (a !== this.a) { this.a = a; this.wait = 1.6; this.p = null; this.k = 0; } this.wait = on ? this.wait - dt : max(this.wait, .35);
    const p = on ? this.p = this.pick() : this.p, want = on && p && this.wait < 0 && A.toward !== p ? 1 : 0; this.k += (want - this.k) * (1 - exp(-dt * (want ? 4 : 12))); this.on_ = want && this.k > .3;
    if (p && this.k > .01) {
      const q = this.at(p); q.z += p.w ? p.w.R * .9 : clamp(p.r * .55, .07, .30); let [X, Y, z] = this.spot(q); if (!ek && z > A.cp.distanceTo(M.p) - .1 && A.charm.on(X, Y)) { const h = this.spot(A.cat.rig.at('head', [.18, 0, .42], this.hw ||= V3()).applyMatrix4(M.W)); if (h[1] - 26 < Y) Y = h[1] - 26; } const W = innerWidth, H = innerHeight, safe = this.safe = A.t > (this.st || 0) ? (this.st = A.t + 2, max(0, $('#when').offsetTop - 15)) : this.safe || 0, y0 = (H > 520 ? this.tip ? 262 : 134 : 74) + safe, y1 = H - (H > 520 ? 176 : 96), tool = Y < 250 + safe || H < 520, x1 = W - (tool ? 96 : 46), y_ = clamp(Y - 16, y0, y1), x_ = clamp(X, 46, x1), off = hypot(X - x_, Y - 16 - y_) > 30 || z < .05, fresh = this.k < .05 || !this.x, e = fresh ? 1 : 1 - exp(-dt * (off ? 9 : 26)); this.x += (x_ - this.x) * e; this.y += (y_ - this.y) * e; this.e.style.transform = `translate(${this.x.toFixed(1)}px,${this.y.toFixed(1)}px)`; this.e.style.opacity = this.k.toFixed(3); if (off !== this.off) { this.off = off; this.e.classList.toggle('off', off); } if (off) this.tri.style.transform = `rotate(${Math.atan2(Y - 16 - y_, X - x_).toFixed(3)}rad) translate(27px)`; const s = p.name || NAME[p.id] || (/^back-/.test(p.id) ? 'Back through the wreath' : ''); if (s !== this.s) { this.word.textContent = this.s = s; this.ww = this.word.offsetWidth; } const sh = off ? 0 : clamp(this.x, this.ww / 2 + 10, W - this.ww / 2 - 10) - this.x; if (abs(sh - (this.sh || 0)) > .5) { this.sh = sh; this.word.style.marginLeft = `${sh.toFixed(0)}px`; } } else if (this.e.style.opacity !== '0') this.e.style.opacity = '0';
    // whatever else is within reach
    const l = on && this.wait < 0 && !a.ascii ? (a.pois || []).filter(o => o !== p && this.new_(o) && !A.known.has(o.id) && hypot(this.at(o).x - M.p.x, this.w.y - M.p.y) < 2.4 * M.scale) : []; for (const d of this.dots) if (d.p && !l.includes(d.p)) { d.ok = false; if (d.k < .02) d.p = null; } for (const o of l) if (!this.dots.some(d => d.p === o)) { const d = this.dots.find(d => !d.p); if (d) { d.p = o; d.k = 0; d.at = 0; } }
    for (const d of this.dots) { if (!d.p) { if (d.shown) { d.shown = 0; d.e.style.opacity = '0'; } continue; } const q = this.at(d.p), [X, Y, z] = this.spot(q); if (l.includes(d.p) && (d.at -= dt) < 0) { d.at = .15; d.ok = z > .2 && X > 14 && X < innerWidth - 14 && Y > 130 && !(X > innerWidth - 74 && Y < 250) && Y < innerHeight - 40 && this.clear(q) && !(!A.ek && z > A.cp.distanceTo(M.p) - .25 && A.charm.on(X, Y)) && !(this.k > .3 && hypot(X - this.x, Y - this.y) < 44); } d.k += ((d.ok ? 1 : 0) - d.k) * (1 - exp(-dt * 6)); d.shown = 1; d.e.style.opacity = (.85 * d.k).toFixed(3); d.e.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`; }
    this.tips(dt, on);
  }
  /** nothing solid between the eye and it */
  clear(q) { const a = this.app.area, e = this.app.view.cam.position; if (!a.wall) return true; const x = q.x - e.x, y = q.y - e.y, z = q.z - e.z, L = hypot(x, y, z); for (let s = .2; s < L - .24; s += .05) if (a.wall(e.x + x * s / L, e.y + y * s / L, e.z + z * s / L)) return false; return true; }
  /** the finger is on the gold paw */
  hit(x, y) { return this.on_ && hypot(x - this.x, y - this.y) < 34 ? this.p : null; }
  /** one thing at a time, and never one they have worked out */
  tips(dt, on) { const e = $('#hint'), A = this.app; if (this.tip) { this.tt += dt; if (this.done.has(this.tip[0]) || this.tt > 11 || A.scene || A.area.ascii) { if (this.tt > 11) this.done.add(this.tip[0]); if (this.tt < 1.4 && !A.scene && !A.area.ascii) return; this.tip = null; this.gap = 4; e.classList.remove('on'); document.body.classList.remove('fresh'); } return; } if (!on || A.area.ascii || $('#say').classList.contains('on')) return; if ((this.gap -= dt) > 0) return; const t = TIPS.find(t => !this.done.has(t[0]) && !(t[0] === 'eyes' && !A.known.size)); if (!t) return; this.tip = t; this.tt = 0; e.textContent = t[1]; e.classList.add('on'); if (t[0] === 'go' || t[0] === 'eyes') document.body.classList.add('fresh'); }
  did(k) { if (!this.done.has(k)) { this.done.add(k); this.app.save(); } }
}
