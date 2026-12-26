// Where the camera stands while he is free to go where he likes.
// It hangs on an arm behind him.  When he walks it drifts round with him, as much as it takes to see where he is going and no more.  Where there is no room
// for the arm it looks for a better side.  It gathers speed and loses it like something that weighs a little, and the place itself has the last word: the lens is never in a wall.
import { PI, cos, sin, abs, min, max, exp, hypot, clamp, mix, S3 } from './lib.js';
import { V3 } from './gfx.js';
const wrap = a => Math.atan2(sin(a), cos(a)), UPS = [0, .18, .42, .72, 1.02], S5 = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
/** towards a goal, like something on a spring that never swings past it.  o: { x, v } */
const spring = (o, to, w, dt) => { const e = exp(-w * dt), d = o.x - to, q = (o.v + w * d) * dt; o.x = to + (d + q) * e; o.v = (o.v - w * q) * e; return o.x; };
/** Greenery makes way for the lens and for him, so to the camera it is no wall; only the wood in the middle is.
 *  trees: [x, y, foot, how far the lowest boughs reach, height, how much of that is the dark middle].  Gives back a question: is (x, y, z) among boughs? */
export const boughs = trees => { const q = .5, m = new Map(), key = (i, j) => i * 4096 + j; for (const t of trees) for (let i = Math.floor((t[0] - t[3]) / q); i <= Math.floor((t[0] + t[3]) / q); i++) for (let j = Math.floor((t[1] - t[3]) / q); j <= Math.floor((t[1] + t[3]) / q); j++) { const k = key(i, j); (m.get(k) || m.set(k, []).get(k)).push(t); }
  return (x, y, z) => { const l = m.get(key(Math.floor(x / q), Math.floor(y / q))); if (l) for (const [a, b, c, r, h, w] of l) { const u = (z - c) / h; if (u < 0 || u > 1) continue; const d = hypot(x - a, y - b), R = r * (1 - u) ** .8 + .03; if (d < R && d > w * R + .015) return true; } return false; }; };
export class Eye {
  constructor(app) { this.app = app; this.real = this.pace = this.feel = 0; this.wa = this.we = 0; this.goal = null; this.next = 0; this.B = V3(); this.B1 = V3(); this.B2 = V3(); this.to = V3(); this.P = [0, 1, 2].map(() => ({ x: 0, v: 0 })); this.O = [0, 1, 2].map(() => ({ x: 0, v: 0 })); this.arm = { x: 1, v: 0 }; this.up = { x: 0, v: 0 }; this.hold = 0; this.off = null; this.fl = null; this.free = 0; this.at = V3(); this.see = V3(); }
  /** the finger let go while it was still moving */
  fling(x, y) { this.fl = [clamp(x, -5, 5), clamp(y, -3, 3)]; }
  /** How long the arm can be this way: the farthest spot with room for the lens, and next to nothing between it and him.  A table leg does not count */
  reach(b, y, e, want) {
    const a = this.app.area; if (!a.solid) return want; const cx = cos(y) * cos(e), cy = sin(y) * cos(e), cz = sin(e), h = .05 * min(1, max(.4, this.app.M.scale)); let last = 0, hits = 0, leaf = 0, thin = 0; const lf = a.leafy;
    for (let s = 3 * h; s <= want + .001; s += h) { const X = b.x + cx * s, Y = b.y + cy * s, Z = b.z + cz * s; if (lf && lf(X, Y, Z)) { leaf = s; continue; } if (a.wall && a.wall(X, Y, Z)) { if (a.legs && thin < 4 && a.legs(X, Y, Z, y)) { thin++; continue; } if (++hits > 1) break; continue; } if (!a.solid(X, Y, Z)) last = s; else if (!a.wall) break; }
    return last < .66 * want ? max(last, leaf) : last; // it looks through boughs, but if it can stand in the open it does
  }
  /** The same, for all that the lens takes in and not only for the line down its middle: a wall just beside that line fills half the picture */
  cone(b, y, e, want, S = this.app.M.scale) { let L = this.reach(b, y, e, want); for (const [q, m] of [[.10, .30], [-.10, .30], [.21, .72], [-.21, .72]]) { if (L <= m * S) break; L = min(L, this.reach(b, y + q, e, want) + m * S); } return L; }
  /** where he will be so many seconds from now: along the way he has been sent, or else straight on.  null: that is inside something, so he will not */
  ahead(i, t, B) {
    const M = this.app.M, w = this.app.path, S = M.scale, o = (this.S_ ||= [V3(), V3(), V3(), V3()])[i], a = this.app.area; let n = this.pace * S * t, x = M.p.x, y = M.p.y;
    if (w && w.length) { for (const q of w) { const dx = q.x - x, dy = q.y - y, l = hypot(dx, dy); if (l >= n) { x += dx * n / (l || 1); y += dy * n / (l || 1); n = 0; break; } x = q.x; y = q.y; n -= l; } } else { x += cos(M.dir) * n; y += sin(M.dir) * n; }
    o.set(B.x + x - M.p.x, B.y + y - M.p.y, B.z); return a.wall && a.wall(o.x, o.y, o.z) ? null : o;
  }
  /** the best side to look from.  el: how low it may be; back: how much it matters to be behind him; F: something worth seeing too; front: his face */
  choose(b, want, { el, back = 0, F = null, front = null, then = null }) {
    const A = this.app, M = A.M, y0 = A.az, behind = M.yaw + PI, to = F ? Math.atan2(F.y - M.p.y, F.x - M.p.x) : 0, far = F ? S3(.5, 1.5, hypot(F.x - M.p.x, F.y - M.p.y)) : 0, side = mix(2.15, 2.98, far);
    const taste = (y, e) => { let s = -.22 * abs(wrap(y - y0)) - .55 * max(0, e - el); if (back) s -= back * (1 - cos(y - behind)) / 2; if (F) s -= abs(abs(wrap(y - to)) - side) * mix(.30, .62, far); if (front !== null) s -= 1.2 * (1 - cos(y - front)) / 2; return s; }, room = (y, e) => { let f = min(1, this.cone(b, y, e, want) / want); if (then && f > .3) f = min(f, 1.25 * this.reach(then, y, e, want) / want); return 1.5 * S3(.2, .9, f) + .5 * f; };
    let best = -1e9, r = null; for (const u of UPS) for (let k = -12; k < 12; k++) { const y = y0 + k * PI / 12, t = taste(y, el + u); if (t + 2 <= best) continue; const s = t + room(y, el + u); if (s > best) { best = s; r = [y, el + u]; } }
    const g = this.goal; return g && taste(g[0], g[1]) + room(g[0], g[1]) > best - .14 ? g : r;
  }
  /** one frame; gives back how wide the lens is */
  tick(dt, port) {
    const A = this.app, M = A.M, a = A.area, C = a.cam, S = M.scale, cut = A.jumpCam, ch = A.charm.c, quiet = A.t - A.lastDrag, { B, to } = this, way = A.path, pushing = M.v > .12 && M.mode === 'go'; { const l = this.lp ||= V3(1e9, 0, 0), n = hypot(M.p.x - l.x, M.p.y - l.y) / (max(dt, 1e-3) * S); this.real = cut || n > 6 ? M.v : this.real + (n - this.real) * (1 - exp(-dt * 12)); l.copy(M.p); } const pace = min(M.v, this.real * 1.15), going = pushing && pace > .12; this.pace = pace; if (cut) { this.goal = null; this.off = null; this.next = 0; this.wa = this.we = 0; this.fl = null; }
    B.set(M.p.x + cos(M.yaw) * .06 * S, M.p.y + sin(M.yaw) * .06 * S, M.p.z + (C.lift + .05 * port) * S); const want = C.dist * A.zoom * mix(.92, 1.10, port) * S * (1 + .14 * clamp(M.v / 2)) * (1 - .32 * ch);
    // out of a scene: from where the scene left it, not from where it was before
    if (this.free !== A.frames - 1 && !cut) { const x = A.cp.x - B.x, y = A.cp.y - B.y, z = A.cp.z - B.z, L = hypot(x, y, z) || 1; if (L < 6 * S) { A.az = Math.atan2(y, x); A.el = clamp(Math.asin(clamp(z / L, -1, 1)), C.el, .8); } this.arm.x = min(want, max(L, .5 * want)); this.arm.v = 0; for (let i = 0; i < 3; i++) { this.P[i].x = B.getComponent(i); this.P[i].v = 0; this.O[i].x = this.O[i].v = 0; } this.up.x = A.el; this.up.v = 0; this.off = { t: 0, T: 1.5, cp: A.cp.clone(), ct: A.ct.clone(), first: 1 }; this.goal = null; this.next = 0; this.wa = this.we = 0; } this.free = A.frames;
    // the finger
    if (quiet < .04) { this.goal = null; this.wa = this.we = 0; } if (this.fl) { const f = this.fl; { A.az -= f[0] * dt; A.el = clamp(A.el + f[1] * dt, -.05, 1.15); const k = exp(-dt * 4.6); f[0] *= k; f[1] *= k; if (hypot(f[0], f[1]) < .04) this.fl = null; } }
    // is there room, here and where he will be in half a second?
    const F = A.poi && !A.poi.wide ? (A.poi.move ? A.poi.move() : A.poi.at) : null, look = F && hypot(F.x - M.p.x, F.y - M.p.y) > .22 * S ? F : null, P1 = going ? this.ahead(0, .24, B) : null, P2 = going ? this.ahead(1, .48, B) : null, P3 = going ? this.ahead(2, .90, B) : null, B2 = this.B2.copy(P2 || P1 || B);
    this.next -= dt; if (this.arm.x < .6 * S) this.next = min(this.next, .034); if (this.next <= 0 || cut) { this.next = .12; const r = min(this.cone(B, A.az, A.el, want), P2 ? this.reach(P2, A.az, A.el, want) : 9, P3 ? this.reach(P3, A.az, A.el, want) * 1.2 : 9) / want, pet = ch > .05; this.tight = r < .68 || this.arm.x < .55 * S; { const b = P2 || B, f = q => min(1, (this.reach(B, A.az + q, A.el, want) + this.reach(b, A.az + q, A.el, want)) / (1.6 * want)), l = min(f(.45), .5 + .5 * f(.85)), m = min(f(-.45), .5 + .5 * f(-.85)); this.feel = going ? l - m : 0; } let left = 0; if (way && way.length) { left = hypot(way[0].x - M.p.x, way[0].y - M.p.y); for (let i = 1; i < way.length; i++) left += hypot(way[i].x - way[i - 1].x, way[i].y - way[i - 1].y); } this.left = left;
      if (quiet > (this.arm.x < .6 * S ? .15 : this.tight ? .5 : 1.4) && (this.tight || look || pet || this.goal)) { const g = this.choose(going ? B2 : B, want, { then: P3, el: pet ? (abs(M.cur.pr) > 1 ? .34 : .14) : C.el, back: going ? .40 : 0, F: look, front: pet ? M.yaw + .74 * A.charm.side : null }); this.goal = g; if (!this.tight && !look && !pet && r > .9) this.goal = null; if (cut && g) { A.az = g[0]; A.el = g[1]; this.goal = null; } } else if (quiet <= (this.arm.x < .6 * S ? .15 : .5)) this.goal = null; }
    // round, and up or down: it takes a moment to get going and a moment to stop
    { const g = this.goal, q = this.tight || this.arm.x < .6 * S ? 1 - S3(.55, 1.0, this.arm.x / S) : 0, k = 2.7 + 3.6 * q, lim = this.tight ? 2.5 + 3 * q : 1.35 + 4 * q, acc = (this.tight ? 13 + 42 * q : 5 + 50 * q) * dt; let va = 0, ve = 0; if (g) { va = clamp(wrap(g[0] - A.az) * k, -lim, lim); ve = clamp((g[1] - A.el) * k, -1.2, 1.2); } else if (going && quiet > 1.6) { va = .95 * sin(M.yaw + PI - A.az) * clamp(M.v / .8) * S3(.35, 1.4, this.left / S) + 1.5 * this.feel * clamp(this.pace / .5); ve = clamp((C.el - A.el) * 1.4, -.5, .5); } this.wa += clamp(va - this.wa, -acc, acc); this.we += clamp(ve - this.we, -acc, acc); if (quiet > .04) { A.az += this.wa * dt; A.el += this.we * dt; } }
    // no room behind him?  up, and look down over whatever is in the way
    const soon = [[P1, 1], [P2, 1], [P3, 1.3]], room = (e, c) => { let d = c; for (const [p, k] of soon) if (p && d > .3 * want) d = min(d, k * this.reach(p, A.az, e, want)); return d; };
    // (not where it would have to climb through a table top to get there: what is in the clear now stays in the clear)
    const c0 = this.cone(B, A.az, A.el, want); let up = A.el, d0 = room(up, c0); if (d0 < .72 * want) for (let q = up + .12; q < 1.36; q += .12) { const c = this.cone(B, A.az, q, want); if (c < .7 * min(c0, .8 * want)) { if (c0 > .26 * want) break; continue; } const d1 = room(q, c); if (d1 > d0 * 1.1 + .02) { d0 = d1; up = q; if (d1 > .8 * want) break; } }
    if (cut) { this.up.x = up; this.up.v = 0; } else if (up < this.up.x - .04 && this.cone(B, A.az, this.up.x, want) < .8 * c0) { this.hold = 0; spring(this.up, up, 9, dt); } /* a table top over him: down again, and quickly */ else if (up > this.up.x) { this.hold = .45; spring(this.up, up, this.arm.x < .85 * S ? 12 : 7, dt); } else if ((this.hold -= dt) < 0) spring(this.up, up, 2.6, dt); else this.up.v *= exp(-dt * 8); const e = max(A.el, this.up.x);
    // what it hangs on, and what it looks at, follow him a breath behind
    to.set(cos(M.yaw) * M.v * .10 * S, sin(M.yaw) * M.v * .10 * S, (C.over || 0) * port * S * (1 - ch)); if (F) { const x = F.x - B.x, y = F.y - B.y, z = F.z - B.z, l = hypot(x, y, z), k = .30 * min(1, .5 * S / (l || 1)); to.x += x * k; to.y += y * k; to.z += z * k; }
    for (let i = 0; i < 3; i++) { const p = this.P[i], o = this.O[i]; if (cut) { p.x = B.getComponent(i); o.x = to.getComponent(i); p.v = o.v = 0; } else { spring(p, B.getComponent(i), 11, dt); spring(o, to.getComponent(i), 4.5, dt); } }
    const [px, py, pz] = this.P.map(q => q.x), piv = this.B2.set(px, py, pz);
    // The arm: in quickly, out slowly.  What will come between them in the next half second counts already, so that it has drawn in by the time it has to
    let L = min(this.cone(piv, A.az, e, want), this.reach(B, A.az, e, want)); if (going) { const n = M.v * S; for (const t of [.14, .28, .42]) { this.B1.set(B.x + cos(M.dir) * n * t, B.y + sin(M.dir) * n * t, B.z); L = min(L, this.reach(this.B1, A.az, e, want) + .10 * S * t / .42); } } L = max(L, .34 * S); if (cut) { this.arm.x = L; this.arm.v = 0; } else spring(this.arm, L, L < this.arm.x ? 11 : this.arm.x < .85 * S ? 5 : 2.8, dt); let d = A.cd = this.arm.x;
    const cy = cos(A.az) * cos(e), sy = sin(A.az) * cos(e), ze = sin(e), at = this.at, see = this.see.set(px + this.O[0].x, py + this.O[1].x, pz + this.O[2].x);
    // never, for one moment, inside something
    if (a.wall) { const lf = a.leafy, w = s => a.wall(px + cy * s, py + sy * s, pz + ze * s) && !(lf && lf(px + cy * s, py + sy * s, pz + ze * s)) && !(a.legs && a.legs(px + cy * s, py + sy * s, pz + ze * s, A.az)); if (w(d) || w(d + .05) || w(d - .04)) { let s = d, n = 0; for (; s > .16 * S && n < 4; s -= .03) n = w(s) ? 0 : n + 1; d = max(.16 * S, s + .03); if (d < this.arm.x) { this.arm.x = d; this.arm.v = min(0, this.arm.v); } } }
    at.set(px + cy * d, py + sy * d, 0); at.z = max(pz + ze * d, (a.low ? a.low(at.x, at.y) : 0) + .07);
    if (this.off) { const o = this.off; if (o.first) { o.first = 0; o.cp.sub(at); o.ct.sub(see); } o.t += dt; const k = 1 - S5(o.t / o.T); if (k <= 0) this.off = null; else { at.addScaledVector(o.cp, k); see.addScaledVector(o.ct, k); if (a.low) at.z = max(at.z, a.low(at.x, at.y) + .06); } }
    A.cp.copy(at); A.ct.copy(see); return (C.fov || 56) + 7 * port + 13 * clamp((.8 * want - d) / want);
  }
}
