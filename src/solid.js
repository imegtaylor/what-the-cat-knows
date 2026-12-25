// What is really there.  Every drawn triangle, needle and ball of a place is turned into small cubes, once, when the place is made.
// Where he can stand, whether he fits, where a paw comes down, which leaps are possible and where the camera may be are all read from
// these same cubes, so nothing that can be seen can be walked through.
import * as T from 'three';
import { min, max, abs, hypot, PI, TAU, cos, sin, breath } from './lib.js';
const v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export class Solid {
  /** lo, hi: the part of the place that matters; h: side of a cube; ground(x, y): the lie of the land, if it is not flat; k: how big he is here */
  constructor(lo, hi, h, { ground = null, k = 1 } = {}) {
    this.lo = lo; this.h = h; this.k = k; const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h)); [this.nx, this.ny, this.nz] = n; this.D = new Uint8Array(n[0] * n[1] * n[2]); this.G = null; this.gf = ground; this.dyn = [];
    if (ground) { const G = this.G = new Float32Array(n[0] * n[1]); for (let a = 0; a < n[0]; a++) for (let b = 0; b < n[1]; b++) G[a * n[1] + b] = ground(lo[0] + (a + .5) * h, lo[1] + (b + .5) * h); }
  }
  put(x, y, z) { const { lo, h, nx, ny, nz } = this, a = Math.floor((x - lo[0]) / h), b = Math.floor((y - lo[1]) / h); if (a < 0 || b < 0 || a >= nx || b >= ny) return; const q = (z - lo[2] - (this.G ? this.G[a * ny + b] : 0)) / h, c = Math.floor(q); if (c < 0 || c >= nz) return; const i = (a * ny + b) * nz + c, t = 1 + Math.floor((q - c) * 254); if (t > this.D[i]) this.D[i] = t; }
  /** seen: which corners have been set down already */
  tri(P, i, j, k, seen) {
    const ax = P[i], ay = P[i + 1], az = P[i + 2], bx = P[j], by = P[j + 1], bz = P[j + 2], cx = P[k], cy = P[k + 1], cz = P[k + 2], e = max((bx - ax) ** 2 + (by - ay) ** 2 + (bz - az) ** 2, (cx - ax) ** 2 + (cy - ay) ** 2 + (cz - az) ** 2, (cx - bx) ** 2 + (cy - by) ** 2 + (cz - bz) ** 2), h = this.h;
    if (e < h * h * .8) { i /= 3; j /= 3; k /= 3; if (!seen[i]) { seen[i] = 1; this.put(ax, ay, az); } if (!seen[j]) { seen[j] = 1; this.put(bx, by, bz); } if (!seen[k]) { seen[k] = 1; this.put(cx, cy, cz); } return; }
    const m = Math.ceil(Math.sqrt(e) / (h * .6)); if (m > 1200) return; for (let p = 0; p <= m; p++) for (let q = 0; q <= m - p; q++) { const u = p / m, v = q / m, w = 1 - u - v; this.put(ax * w + bx * u + cx * v, ay * w + by * u + cy * v, az * w + bz * u + cz * v); }
  }
  /** With later() the work is only written down, and settle() does it a little at a time in between other things */
  later() { this.todo = []; return this; }
  async settle(ms = 16) { const l = this.todo || []; this.todo = null; let t = performance.now(); for (const f of l) for (const _ of f()) if (performance.now() - t > ms) { await (ms < 12 ? new Promise(r => setTimeout(r, 0)) : breath()); t = performance.now(); } return this; }
  run(f) { if (this.todo) this.todo.push(f); else for (const _ of f()); return this; }
  /** something to be done in its turn */
  also(f) { return this.run(function* () { f(); }); }
  /** everything under `root` that has a surface; skip(o): not this one */
  add(root, skip) { return this.run(() => this.adding(root, skip)); }
  *adding(root, skip = () => false) {
    const me = this, { lo, h, nx, ny, nz } = this, hi = [lo[0] + nx * h, lo[1] + ny * h], bb = new T.Box3(), M = new T.Matrix4(), W = new T.Matrix4(), v = v3(), zt = this.G ? 1e9 : lo[2] + nz * h; root.updateMatrixWorld(true);
    const one = function* (g, m, many = false) { g.boundingBox || g.computeBoundingBox(); bb.copy(g.boundingBox).applyMatrix4(m); if (bb.max.x < lo[0] || bb.min.x > hi[0] || bb.max.y < lo[1] || bb.min.y > hi[1] || bb.min.z > zt) return; const p = g.attributes.position, n = p.count, Q = new Float32Array(3 * n), I = g.index && g.index.array, seen = new Uint8Array(n);
      if (p.array instanceof Float32Array && !p.isInterleavedBufferAttribute && p.itemSize === 3) { const A = p.array, e = m.elements; for (let i = 0; i < 3 * n; i += 3) { const x = A[i], y = A[i + 1], z = A[i + 2], w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15]); Q[i] = (e[0] * x + e[4] * y + e[8] * z + e[12]) * w; Q[i + 1] = (e[1] * x + e[5] * y + e[9] * z + e[13]) * w; Q[i + 2] = (e[2] * x + e[6] * y + e[10] * z + e[14]) * w; } } else for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); Q[3 * i] = v.x; Q[3 * i + 1] = v.y; Q[3 * i + 2] = v.z; }
      if ((many && n > 700) || (bb.max.distanceTo(bb.min) < h * 3 && n > 12)) { for (let i = 0; i < n; i++) me.put(Q[3 * i], Q[3 * i + 1], Q[3 * i + 2]); return; }
      const N = I ? I.length : n; for (let i = 0; i < N; i += 3) { if (I) me.tri(Q, 3 * I[i], 3 * I[i + 1], 3 * I[i + 2], seen); else me.tri(Q, 3 * i, 3 * i + 3, 3 * i + 6, seen); if (i % 1500 === 0) yield; } };
    const all = []; root.traverse(o => { if (o.isMesh && !skip(o) && o.geometry.attributes.position) all.push(o); });
    for (const o of all) {
      yield; const g = o.geometry, A = g.attributes;
      // a shoot of fir is a stick with needles round it
      if (A.iA && A.iX) { const a = A.iA.array, x = A.iX.array, c = min(g.instanceCount, a.length / 4), e = o.matrixWorld; for (let i = 0; i < c; i++) { const L = .125 * a[4 * i + 3]; if (L < 1e-4) continue; const s = max(2, Math.ceil(L / h)); for (let q = 0; q <= s; q++) { v.set(a[4 * i] + x[4 * i] * L * q / s, a[4 * i + 1] + x[4 * i + 1] * L * q / s, a[4 * i + 2] + x[4 * i + 2] * L * q / s).applyMatrix4(e); this.put(v.x, v.y, v.z); } if (i % 500 === 0) yield; } continue; }
      if (g.isInstancedBufferGeometry || (o.material.transparent && !o.userData.solid)) continue;
      // many of the same (a wood of firs): the surface is sampled once for each size, and then set down wherever one stands
      if (o.isInstancedMesh && o.count > 3 && A.position.count > 700) {
        const no = this.no ||= new Uint8Array(nx * ny).fill(255), E = [], P = A.position.array, I = g.index.array, B = o.matrixWorld.elements, s0 = hypot(B[0], B[1], B[2]); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, W); const s = hypot(...W.elements.slice(0, 3)) * s0; if (s > 1e-6) E.push([s, M.multiplyMatrices(o.matrixWorld, W).elements.slice()]); } E.sort((a, b) => a[0] - b[0]);
        for (let a = 0; a < E.length;) { let b = a; while (b < E.length && E[b][0] < E[a][0] * 1.4) b++; const q = h * .62 / E[b - 1][0], top = (nz * h + .4) / E[a][0], seen = new Set(), L = []; for (let i = 0; i < I.length; i += 3) { if (i % 1500 === 0) yield; const x = 3 * I[i], y = 3 * I[i + 1], z = 3 * I[i + 2]; if (min(P[x + 2], P[y + 2], P[z + 2]) > top) continue; const e = max(hypot(P[x] - P[y], P[x + 1] - P[y + 1], P[x + 2] - P[y + 2]), hypot(P[x] - P[z], P[x + 1] - P[z + 1], P[x + 2] - P[z + 2]), hypot(P[y] - P[z], P[y + 1] - P[z + 1], P[y + 2] - P[z + 2])), m = max(1, Math.ceil(e / q)); for (let u = 0; u <= m; u++) for (let w = 0; w <= m - u; w++) { const f = u / m, d = w / m, c = 1 - f - d, X = P[x] * c + P[y] * f + P[z] * d, Y = P[x + 1] * c + P[y + 1] * f + P[z + 1] * d, Z = P[x + 2] * c + P[y + 2] * f + P[z + 2] * d; if (Z > top) continue; const key = (Math.floor(X / q) + 1000) * 4194304 + (Math.floor(Y / q) + 1000) * 2048 + Math.floor(Z / q) + 1000; if (seen.has(key)) continue; seen.add(key); L.push(X, Y, Z); } }
          for (let i = a; i < b; i++) { yield; const e = E[i][1], r = E[i][0] * .5; if (e[12] < lo[0] - r || e[12] > hi[0] + r || e[13] < lo[1] - r || e[13] > hi[1] + r) continue; for (let j = 0; j < L.length; j += 3) { const x = e[0] * L[j] + e[4] * L[j + 1] + e[8] * L[j + 2] + e[12], y = e[1] * L[j] + e[5] * L[j + 1] + e[9] * L[j + 2] + e[13], z = e[2] * L[j] + e[6] * L[j + 1] + e[10] * L[j + 2] + e[14], q = this.col(x, y); if (q < 0) continue; this.put(x, y, z); const c = Math.floor((z - lo[2] - (this.G ? this.G[q] : 0)) / h); if (c >= 0 && c < no[q]) no[q] = c; } } a = b; } continue; }
      if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, W); const e = W.elements; if (abs(e[0]) + abs(e[1]) + abs(e[2]) > 1e-6) yield* one(g, M.multiplyMatrices(o.matrixWorld, W), true); } else yield* one(g, o.matrixWorld);
    }
  }
  /** a round thing, whatever it is made of */
  sphere(x, y, z, r) { return this.also(() => { const n = Math.ceil(PI * r / (this.h * .6)); for (let i = 0; i <= n; i++) { const a = PI * i / n, m = Math.max(1, Math.ceil(TAU * r * sin(a) / (this.h * .6))); for (let j = 0; j < m; j++) { const b = TAU * j / m; this.put(x + r * sin(a) * cos(b), y + r * sin(a) * sin(b), z + r * cos(a)); } } }); }
  /** a level floor, or a whole region that is not a place at all: out(x, y, z) says so */
  floor(z = 0) { return this.also(() => { const { nx, ny, nz, D, lo, h } = this, q = (z - lo[2]) / h, c = max(0, Math.ceil(q) - 1), t = 1 + Math.floor(min(.999, q - c) * 254); for (let i = c; i < D.length; i += nz) D[i] = max(D[i], t); }); }
  out(f) { return this.also(() => { const { nx, ny, nz, D, lo, h } = this; for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) if (f(lo[0] + (a + .5) * h, lo[1] + (b + .5) * h)) D.fill(255, (a * ny + b) * nz, (a * ny + b + 1) * nz); }); }
  /** whatever cannot be reached from the open air at (x, y, z) is the inside of something, and as solid as its skin */
  fill(x, y, z) { return this.run(() => this.filling(x, y, z)); }
  *filling(x, y, z) {
    const { nx, ny, nz, D } = this, A = new Uint8Array(D.length), mx = ny * nz, q = this.col(x, y) * nz + Math.floor((z - this.lo[2] - (this.G ? this.G[this.col(x, y)] : 0)) / this.h), S = [q]; let k = 0;
    // up and down each column as far as it is open, and from there into the four beside it
    while (S.length) {
      const i = S.pop(); if (A[i] || D[i]) continue; const c0 = i - i % nz, c1 = c0 + nz - 1, a = Math.floor(i / mx), b = Math.floor((i % mx) / nz); let l = i, r = i; while (l > c0 && !D[l - 1] && !A[l - 1]) l--; while (r < c1 && !D[r + 1] && !A[r + 1]) r++; A.fill(1, l, r + 1);
      for (const o of [a > 0 ? -mx : 0, a < nx - 1 ? mx : 0, b > 0 ? -nz : 0, b < ny - 1 ? nz : 0]) if (o) for (let j = l + o, on = false; j <= r + o; j++) { const f = !D[j] && !A[j]; if (f && !on) S.push(j); on = f; } if (++k % 400 === 0) yield;
    }
    for (let i = 0; i < D.length; i++) if (!A[i] && !D[i]) D[i] = 255;
  }
  /** the same cubes, grown by r: one look tells whether a round thing fits */
  done(r) { return this.run(() => this.growing(r)); }
  *growing(r = .12 * this.k) {
    const { nx, ny, nz, D, h } = this, F = this.F = new Uint8Array(D.length), R = Math.ceil(r / h), off = [], my = nz, mx = ny * nz; this.r = r; for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) if (hypot(a, b) * h <= r + h * .3) off.push([a, b, a * mx + b * my]);
    for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) { if (!b && a % 4 === 0) yield; const in_ = a >= R && b >= R && a < nx - R && b < ny - R, i0 = (a * ny + b) * nz, e = a > 0 && b > 0 && a < nx - 1 && b < ny - 1; for (let c = 0; c < nz; c++) { const i = i0 + c; if (!D[i]) continue; if (e && D[i - mx] && D[i + mx] && D[i - my] && D[i + my]) { F[i] = 1; continue; } if (in_) for (const o of off) F[i + o[2]] = 1; else for (const [p, q, o] of off) if (a + p >= 0 && b + q >= 0 && a + p < nx && b + q < ny) F[i + o] = 1; } }
  }
  col(x, y) { const a = Math.floor((x - this.lo[0]) / this.h), b = Math.floor((y - this.lo[1]) / this.h); return a < 0 || b < 0 || a >= this.nx || b >= this.ny ? -1 : a * this.ny + b; }
  /** is there anything at this very point? (outside of everything counts as solid) */
  at(x, y, z, A = this.D) { const q = this.col(x, y); if (q < 0) return 1; const c = Math.floor((z - this.lo[2] - (this.G ? this.G[q] : 0)) / this.h); return c < 0 ? 1 : c >= this.nz ? 0 : A[q * this.nz + c]; }
  /** does a ball as wide as he is touch anything here? */
  near(x, y, z) { return this.at(x, y, z, this.F); }
  /** the top of the highest thing here between two heights, or null */
  top(x, y, z0, z1) { const q = this.col(x, y); if (q < 0) return null; const { h, nz, D } = this, g = this.lo[2] + (this.G ? this.G[q] : 0), a = max(0, Math.floor((z0 - g) / h)), i0 = q * nz; for (let c = min(nz - 1, Math.floor((z1 - g) / h)); c >= a; c--) { const t = D[i0 + c]; if (t) return c === 0 && this.gf ? this.gf(x, y) : g + (c + (t - 1) / 254) * h; } return null; }
  /** Deepest overlap of a ball with anything, and which way is out (level); 0 if none.  It grows from nothing as the ball comes nearer, also for what is lower or higher than its middle, so that whoever is held back by it is never pushed all of a sudden */
  ball(x, y, z, r, o, zm = -1e9) {
    const { lo, h, nx, ny, nz, D } = this, a0 = Math.floor((x - r - lo[0]) / h), a1 = Math.floor((x + r - lo[0]) / h), b0 = Math.floor((y - r - lo[1]) / h), b1 = Math.floor((y + r - lo[1]) / h), r2 = r * r; let px = 0, py = 0, dm = 0;
    for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) {
      const dx = x - (lo[0] + (a + .5) * h), dy = y - (lo[1] + (b + .5) * h), l2 = dx * dx + dy * dy; if (l2 >= r2) continue; const out = a < 0 || b < 0 || a >= nx || b >= ny; let e = 0;
      if (!out) { const q = a * ny + b, g = lo[2] + (this.G ? this.G[q] : 0), hz = Math.sqrt(r2 - l2) * .8, cz = (z - g) / h, c0 = max(0, Math.floor((max(z - hz, zm) - g) / h)), c1 = min(nz - 1, Math.floor((z + hz - g) / h)), i0 = q * nz; e = 9; for (let c = c0; c <= c1; c++) if (D[i0 + c]) { const v = c > cz ? c - cz : c + 1 < cz ? cz - c - 1 : 0; if (v < e) e = v; if (!v) break; } if (e > 8) continue; e *= h / .8; }
      const l = Math.sqrt(l2), d = Math.sqrt(max(r2 - e * e, 0)) - l; if (d <= 0) continue; if (d > dm) dm = d; if (l > 1e-6) { px += dx / l * d; py += dy / l * d; } }
    if (o) { const l = hypot(px, py); o.x = l > 1e-9 ? px / l * dm : 0; o.y = l > 1e-9 ? py / l * dm : 0; } return dm; }
  /** could he stand here with his paws at z?  low: what is lower than this he steps on or over */
  fits(x, y, z, low = .105, high = .335) { const { h, k } = this, slim = z - (this.G ? this.G[max(0, this.col(x, y))] : 0) > .30 * k; if (!slim) { for (let q = z + low * k; q < z + high * k; q += h) if (this.near(x, y, q)) return false; return !this.near(x, y, z + (high + .01) * k); } for (const q of [.15, .24, .31]) if (this.ball(x, y, z + q * k, .092 * k) > .012 * k) return false; return true; }
  /** how high he would stand here: the lowest place with room for him, or null.  levels: how high it is worth looking */
  stand(x, y, up = 1.35) {
    const { h, nz, D, k } = this, q = this.col(x, y); if (q < 0) return null; const g = this.lo[2] + (this.G ? this.G[q] : 0), i0 = q * nz, n = min(nz, Math.ceil((up - this.lo[2]) / h)); let free = 1e9; for (let c = 0; c < n; c++) { if (this.no && c >= this.no[q]) return null; if (!D[i0 + c] || c + 1 >= nz || D[i0 + c + 1]) continue; const z = c === 0 && this.gf ? this.gf(x, y) : g + (c + (D[i0 + c] - 1) / 254) * h, high = z - g > .30 * k, E = []; let t = z; for (const [a, b] of RIM) { const s = this.top(x + a * k, y + b * k, z - (high ? .11 : .07) * k, z + .08 * k); E.push(s ?? z); if (s === null) { if (high) { t = null; break; } } else t = max(t, s); } if (t !== null && high) for (const [a, b] of [[.09, 0], [0, .09]]) { const p = this.top(x + a * k, y + b * k, z - .3 * k, z + .3 * k), q = this.top(x - a * k, y - b * k, z - .3 * k, z + .3 * k); if (p !== null && q !== null ? abs(p - q) > .12 * k : p !== null ? abs(p - z) > .09 * k : q !== null && abs(q - z) > .09 * k) { t = null; break; } } if (t !== null && this.fits(x, y, t)) return t; } return null;
  }
  /** a leap: how high it has to go to clear what is in the way, or 0 if it cannot be done */
  arc(a, b, hs = [.10, .24, .38]) {
    const d = hypot(b.x - a.x, b.y - a.y), k = this.k; for (const hi of hs) { const top = max(a.z, b.z) + hi * k + .05 * d, q = ((Math.sqrt(top - a.z) + Math.sqrt(top - b.z)) / 2) ** 2; let ok = true; for (let i = 1; i < 9 && ok; i++) { const u = i / 9, x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u, z = a.z + (b.z - a.z) * u + q * 4 * u * (1 - u); if (this.ball(x, y, z + .20 * k, .088 * k) > .02 * k || (i > 1 && i < 8 && this.ball(x, y, z + .10 * k, .05 * k) > .015 * k)) ok = false; } if (ok) return hi; } return 0;
  }
}
const RIM = [[.035, 0], [-.035, 0], [0, .035], [0, -.035]];
/** something that moves, as a box of its own */
export class Thing {
  constructor(o, { box = null, on = () => true, pad = 0 } = {}) { this.o = o; this.on = on; this.pad = pad; if (box) this.b = box; else { const b = new T.Box3(), m = new T.Matrix4(); o.updateWorldMatrix(true, true); m.copy(o.matrixWorld).invert(); const q = new T.Box3(), w = new T.Matrix4(); o.traverse(c => { if (!c.isMesh) return; c.geometry.boundingBox || c.geometry.computeBoundingBox(); q.copy(c.geometry.boundingBox).applyMatrix4(w.multiplyMatrices(m, c.matrixWorld)); b.union(q); }); this.b = b; } this.inv = new T.Matrix4(); this.p = v3(); this.q = v3(); }
  /** overlap of a ball with it, and which way is out */
  ball(x, y, z, r, o) { const { p, q, b } = this, e = this.o.matrixWorld; this.inv.copy(e).invert(); p.set(x, y, z).applyMatrix4(this.inv); q.copy(p).clamp(b.min, b.max); const inside = q.distanceToSquared(p) < 1e-12; if (inside) { const c = b.min.clone().add(b.max).multiplyScalar(.5); const ex = (b.max.x - b.min.x) / 2 - abs(p.x - c.x), ey = (b.max.y - b.min.y) / 2 - abs(p.y - c.y); if (ex < ey) q.x = p.x > c.x ? b.max.x : b.min.x; else q.y = p.y > c.y ? b.max.y : b.min.y; } q.applyMatrix4(e); const dx = inside ? q.x - x : x - q.x, dy = inside ? q.y - y : y - q.y, dz = z - q.z, l = hypot(dx, dy, inside ? 0 : dz), d = inside ? r + l : r - l; if (d <= 0) return 0; const m = hypot(dx, dy); if (o) { o.x = m > 1e-6 ? dx / m * d : 0; o.y = m > 1e-6 ? dy / m * d : 0; } return m > 1e-6 ? d : 0; }
  /** the ground it covers: middle, half sides, turn, bottom and top */
  foot() { const b = this.b, e = this.o.matrixWorld; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < 8; i++) { const v = this.p.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(e); x0 = min(x0, v.x); x1 = max(x1, v.x); y0 = min(y0, v.y); y1 = max(y1, v.y); z0 = min(z0, v.z); z1 = max(z1, v.z); } return { x0, x1, y0, y1, z0, z1 }; }
}

/** him and whatever runs on rails.  It stops short of any part of him that is low enough to be hit */
const LOWS = [['fpL', [.106, .036, .012]], ['fpR', [.106, -.036, .012]], ['hpL', [-.122, .038, .012]], ['hpR', [-.122, -.038, .012]], ['pelvis', [-.19, 0, .16]], ['chest', [.10, 0, .16]], ['head', [.25, 0, .295]], ['t3', [-.285, 0, .235]], ['t6', [-.37, 0, .230]], ['t9', [-.47, 0, .222]]], v1 = v3(), v2 = v3(), v4 = v3(), I1 = new T.Matrix4();
export function inTheWay(app, cars) {
  const M = app.M, R = app.cat.rig; if (M.mode === 'air') return false;
  for (const c of cars) { const e = c.o.matrixWorld, m = e.elements, s = hypot(m[0], m[1], m[2]), L = (c.b.max.x - c.b.min.x) * s; if (hypot(m[12] - M.p.x, m[13] - M.p.y) > .7 + L) continue; I1.copy(e).invert(); for (const [b, p] of LOWS) { R.at(b, p, v1).applyMatrix4(M.W); v2.copy(v1).applyMatrix4(I1); if (v2.z > c.b.max.z + .02 / s) continue; if (v2.x > c.b.min.x - .02 / s && v2.x < c.b.max.x + (c === cars[0] ? .12 + .10 * L : .02) / s && abs(v2.y) < c.b.max.y + .035 / s) return true; } } return false;
}
/** which way is clear of the nearest carriage */
const clear = (M, cars, turn) => { const R = 1.2 * M.scale, o = {}; let b = 0, x = -cos(M.yaw), y = -sin(M.yaw); for (const c of cars) { const d = c.ball(M.p.x, M.p.y, M.p.z + .10 * M.scale, R, o), l = hypot(o.x, o.y); if (d > b && l > 1e-6) { b = d; x = o.x / l; y = o.y / l; } } const c = cos(turn), s = sin(turn); return [x * c - y * s, x * s + y * c]; };
/** somewhere near by, on the same floor, that no carriage comes close to, and that he can reach in one leap */
const refuge = (area, M, cars) => { const k = M.scale, nav = area.nav, S = area.S, z = M.p.z; let b = 1e9, best = null; for (let r = .34; r < 1.15; r += .09) for (let i = 0; i < 16; i++) { const a = i * PI / 8, x = M.p.x + r * k * cos(a), y = M.p.y + r * k * sin(a), c = nav.cell(x, y), h = c < 0 ? NaN : nav.H[c]; if (!(abs(h - z) < .09) || cars.some(q => q.ball(x, y, h + .10 * k, .46 * k, null))) continue; const w = r + .25 * abs(sin((a - M.yaw) / 2)); if (w >= b || S.arc && !S.arc({ x: M.p.x, y: M.p.y, z }, { x, y, z: h })) continue; b = w; best = v3(x, y, h); } return best; };
/** and he goes over it, or waits until it has gone by; true while he is busy with that.  If it cannot go by because of him, he takes a few steps back */
export function goOver(area, A, Q, ux, uy, d, cars) {
  const M = A.M, k = M.scale, L = min(d + .12 * k, .50 * k), nav = area.nav; let s0 = 9, s1 = -1, tall = 0; if (abs(M.p.z - (area.S.gf ? area.S.gf(M.p.x, M.p.y) : 0)) > .12) return false;
  for (const c of cars) { const e = c.o.matrixWorld, m = e.elements, s = hypot(m[0], m[1], m[2]); if (hypot(m[12] - M.p.x, m[13] - M.p.y) > .9 + (c.b.max.x - c.b.min.x) * s) continue; I1.copy(e).invert(); v1.set(M.p.x, M.p.y, m[14] + .05).applyMatrix4(I1); v2.set(M.p.x + ux * L, M.p.y + uy * L, m[14] + .05).applyMatrix4(I1); let u = 0, w = 1; for (const [p, q, lo, hi] of [[v1.x, v2.x, c.b.min.x - .05 / s, c.b.max.x + .05 / s], [v1.y, v2.y, c.b.min.y - .06 / s, c.b.max.y + .06 / s]]) { const r = q - p; if (abs(r) < 1e-9) { if (p < lo || p > hi) { u = 2; break; } continue; } const a = (lo - p) / r, b = (hi - p) / r; u = max(u, min(a, b)); w = min(w, max(a, b)); } if (u < w) { s0 = min(s0, u * L); s1 = max(s1, w * L); tall = max(tall, c.b.max.z * s); } }
  const H = area.held ||= { a: -9, b: -9, till: -9, n: 0 }, now = A.t;
  if (now < H.till) { const [x, y] = clear(M, cars, [0, .9, -.9, 1.6, -1.6][H.n % 5]), v = .26 * k * min(1, (H.till - now) * 4); M.slide(x * v, y * v); Q[0].t = now; Q[0].near = 9; return true; }
  if (s1 < 0) return false; if (now - H.b > .6) { H.a = now; if (now - H.b > 6) H.n = 0; } H.b = now;
  // he cannot turn round sitting down
  if (M.mode === 'pose') { if (abs(M.cur.pr) > .6) M.settle('crouch', 6.5); else M.stand(); Q[0].t = now; }
  if (now - H.a > 1.2 && inTheWay(A, cars)) {
    // stepping back did not help, twice: out of there in one leap
    if (H.n >= 2) { const q = refuge(area, M, cars); if (q) { const e = Q[Q.length - 1]; H.n = 0; H.a = H.b = now; M.steer(M.yaw, 0); A.sound.whoosh(); M.jump(q, { high: .12 }).then(() => { if (A.path === Q) A.path = A.plan(e.x, e.y, e.z) || Q; }); return true; } }
    H.till = now + 1.15; H.n++; H.a = now; return true;
  }
  const g = Q[Q.length - 1], to = Math.atan2(uy, ux), off = Math.atan2(sin(to - M.yaw), cos(to - M.yaw)); if (abs(off) > .3) { M.steer(M.yaw, 0); M.dir = to; Q[0].t = now; return true; } if (s0 > .30 * k) return false; const step = Q[0]; step.t = A.t;
  if (tall < .2) for (let r = s1 + .17 * k; r < s1 + .60 * k; r += .05 * k) { const x = M.p.x + ux * r, y = M.p.y + uy * r, c = nav.cell(x, y), z = c < 0 ? NaN : nav.H[c]; if (!(abs(z - M.p.z) < .09)) continue; M.steer(M.yaw, 0); if (M.v > .25 && s0 > .16) return true; A.sound.whoosh(); M.jump(v3(x, y, z), { high: .13 }).then(() => { if (A.path === Q) { const n = A.plan(g.x, g.y, g.z); A.path = n || Q; } }); return true; }
  M.steer(M.yaw, 0); return true;
}
/** is this part of something that moves about by itself? */
export const loose = o => { for (let q = o; q; q = q.parent) if (q.userData.loose) return true; return false; };
