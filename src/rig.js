// How she stands, walks, sits, jumps and sleeps.  Joints are turned by a pose (a handful of numbers); legs are solved from where the feet are.
import * as T from 'three';
import { PI, TAU, cos, sin, abs, min, max, exp, hypot, clamp, mix, S3 } from './lib.js';
import { BONES, BI, NB, FR, HI } from './body.js';
const v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), quat = () => new T.Quaternion(), REST = BONES.map(b => v3(...b[2])), E_ = new T.Euler();
/** yaw to the left, nose up, roll to the right */
export const turn = (q, yaw, pitch = 0, roll = 0) => q.setFromEuler(E_.set(roll, -pitch, yaw, 'ZYX'));
const LEGS = ['FL', 'FR', 'HL', 'HR'], side = [1, -1, 1, -1];
/** a pose: where the hips are, how the back bends, where each foot is (ahead, to the left, up, how it is tipped) */
export const stand = () => ({ px: 0, pz: .206, pp: 0, pr: 0, py: 0, sa: 0, sl: 0, st: 0, np: 0, hp: 0, hy: 0, hr: 0, tp: .30, tc: -.42, tt: -.95, ty: .85, tw: 1, ear: 0, lid: 0, jaw: 0, puff: 0, sc: 0, f: [[.106, .041, 0, 0], [.106, -.041, 0, 0], [-.122, .049, 0, 0], [-.122, -.049, 0, 0]] });
export const KEYS = ['px', 'pz', 'pp', 'pr', 'py', 'sa', 'sl', 'st', 'np', 'hp', 'hy', 'hr', 'tp', 'tc', 'tt', 'ty', 'tw', 'ear', 'lid', 'jaw', 'puff'];
export const pose = (o = {}) => { const p = stand(); for (const k in o) if (k !== 'f') p[k] = o[k]; if (o.f) p.f = o.f.map((a, i) => a.length < 4 ? [...a, 0] : a.slice()); return p; };
export const lerpPose = (a, b, t, o = stand()) => { for (const k of KEYS) o[k] = mix(a[k], b[k], t); for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) o.f[i][j] = mix(a.f[i][j] || 0, b.f[i][j] || 0, t); return o; };
/** the same thing, the other way round */
export const mirror = p => { const q = pose(p); for (const k of ['pr', 'py', 'sl', 'st', 'hy', 'hr', 'ty']) q[k] = -q[k]; q.f = [1, 0, 3, 2].map(i => { const a = p.f[i]; return [a[0], -a[1], a[2], a[3], -(a[4] || 0)]; }); return q; };
export const POSES = {
  stand: pose({ tp: -.62, tc: -.60, tt: -.35, ty: .70 }),
  sit: pose({ px: -.052, pz: 0.087, pp: .79, sa: -.15, np: -.31, hp: -.33, tp: -0.32, tc: 0.21, tt: 0.82, ty: 2.96, tw: .35, f: [[.022, .022, 0, 0], [.022, -.022, 0, 0], [-.081, .061, 0, .696], [-.081, -.061, 0, .696]] }),
  loaf: pose({ px: -.005, pz: 0.099, pp: .03, sa: .04, np: -.12, hp: -.02, tp: 0.64, tc: -0.15, tt: 0.31, ty: 2.89, tw: .2, f: [[.140, .024, .006, -.3], [.140, -.024, .006, -.3], [-.073, .050, .002, .84], [-.073, -.050, .002, .84]] }),
  doze: pose({ px: -.005, pz: 0.098, pp: 0.015, sa: -0.013, np: -.60, hp: .20, tp: 0.65, tc: -0.16, tt: 0.3, ty: -2.91, tw: .12, lid: 1, f: [[.145, .026, .006, -.3], [.145, -.026, .006, -.3], [-.073, .050, .002, .84], [-.073, -.050, .002, .84]] }),
  /** fast asleep, with his face turned to whoever comes in */
  nap: pose({ px: -.005, pz: 0.098, pp: 0.015, sa: -0.013, np: -.36, hp: .36, hy: 1.05, hr: -.35, tp: 0.65, tc: -0.16, tt: 0.3, ty: 2.75, tw: .12, lid: 1, f: [[.145, .026, .006, -.3], [.145, -.026, .006, -.3], [-.073, .050, .002, .84], [-.073, -.050, .002, .84]] }),
  /** the same, for whoever looks in from just below him: his whole face */
  window: pose({ px: -.005, pz: 0.098, pp: 0.015, sa: -0.013, np: -.46, hp: .20, hy: 1.35, hr: -.18, tp: 0.65, tc: -0.16, tt: 0.3, ty: 2.75, tw: .12, lid: 1, f: [[.145, .026, .006, -.3], [.145, -.026, .006, -.3], [-.073, .050, .002, .84], [-.073, -.050, .002, .84]] }),
  curl: pose({ px: -.02, pz: 0.082, pp: 0.042, pr: 0, py: -1.1, sa: -0.016, sl: 2.2, st: 0, np: -.62, hp: -.26, hy: .74, hr: .30, tp: .30, tc: -.30, tt: 0, ty: -3.4, tw: .05, lid: 1, f: [[.065, .075, .004, -.311, 1.4], [.035, .085, .006, -.311, 1.4], [-.029, .087, .002, .836, .9], [-.029, .053, .004, .836, .9]] }),
  crouch: pose({ px: -.02, pz: .135, pp: -.12, sa: .06, np: .15, hp: .10, tp: .35, tc: -.45, tt: -.2, f: [[.112, .036, 0, 0], [.112, -.036, 0, 0], [-.118, .044, 0, .35], [-.118, -.044, 0, .35]] }),
  stretch: pose({ px: -.055, pz: .230, pp: -.64, sa: .20, np: .42, hp: .22, tp: -1.05, tc: .30, tt: .7, lid: 1, f: [[.206, .040, 0, 0], [.206, -.040, 0, 0], [-.150, .040, 0, 0], [-.150, -.040, 0, 0]] }),
  drink: pose({ px: -.02, pz: 0.198, pp: -0.413, sa: -0.127, np: -0.642, hp: .02, tp: .75, tc: -.55, tt: -.3, lid: .5, f: [[.133, .040, 0, .01], [.133, -.040, 0, .01], [-.139, .048, 0, .064], [-.139, -.048, 0, .064]] }),
  up: pose({ px: -.085, pz: .185, pp: 1.02, sa: .10, np: -.28, hp: -.55, tp: -.55, tc: -.50, tt: -.2, f: [[.080, .034, .300, .5], [.080, -.034, .300, .5], [-.130, .044, 0, .15], [-.130, -.044, 0, .15]] }),
  leap: pose({ pz: .235, pp: .38, sa: -.12, np: -.10, hp: -.10, tp: .10, tc: .10, tt: 0, ear: .4, f: [[.255, .030, .155, .3], [.245, -.030, .170, .3], [-.275, .034, -.030, -1.1], [-.265, -.034, -.020, -1.1]] }),
  tuck: pose({ pz: .225, pp: .02, sa: .22, np: .05, hp: 0, tp: -.25, tc: -.10, tt: .2, ear: .3, f: [[.175, .032, .110, -.6], [.165, -.032, .115, -.6], [-.060, .038, .070, .2], [-.070, -.038, .075, .2]] }),
  reach: pose({ pz: .265, pp: -.52, sa: -.05, np: .32, hp: .10, tp: -.60, tc: -.15, tt: .3, ear: .2, f: [[.185, .034, .005, .1], [.175, -.034, .010, .1], [-.175, .040, .160, -.6], [-.185, -.040, .165, -.6]] }),
  /** up on his hind legs with his front paws on the edge of something */
  lean: pose({ px: .050, pz: .212, pp: 1.16, sa: .34, np: -.42, hp: -.92, tp: .20, tc: -.55, tt: -.3, ty: .5, f: [[.072, .030, .585, .1], [.066, -.012, .585, .1], [-.088, .044, 0, .1], [-.088, -.044, 0, .1]] }),
  /** straight up, and straight down: for small places with sides */
  spring: pose({ pz: .255, pp: .62, sa: .05, np: -.10, hp: -.30, tp: -.55, tc: -.35, tt: .2, ear: .3, f: [[.150, .030, .190, .2], [.140, -.030, .200, .2], [-.150, .036, -.020, -.9], [-.140, -.036, -.015, -.9]] }),
  drop: pose({ pz: .235, pp: -.06, sa: .20, np: .22, hp: -.02, tp: -1.25, tc: -.40, tt: .5, ear: .2, f: [[.092, .032, .040, -.2], [.084, -.032, .045, -.2], [-.082, .040, .050, .2], [-.090, -.040, .055, .2]] }),
  /** sitting in a box: everything tucked in */
  boxed: pose({ px: -.040, pz: 0.089, pp: .75, sa: -.12, np: -.32, hp: -.33, tp: -0.14, tc: 0.49, tt: 1.0, ty: 3.45, tw: .12, f: [[.030, .022, 0, 0], [.030, -.022, 0, 0], [-.069, .058, 0, .695], [-.069, -.058, 0, .695]] }),
  /** melted, on his side, with his face to you */
  side: pose({ pz: .068, pp: .150, pr: 2.147, py: -.013, sa: -.306, sl: -.103, st: -.562, np: -.525, hp: -.276, hy: .243, hr: -.893, tp: -.232, tc: .241, tt: .248, ty: -.096, tw: .4, f: [[.17, .19, .015, -.2, .3], [.13, .175, .060, -.5, .3], [-.10, .20, .015, .1, .4], [-.14, .17, .060, -.1, .4]] }),
  /** all the way over: the belly, and four paws in the air */
  flop: pose({ pz: .064, pp: .119, pr: 2.576, py: .016, sa: -.197, sl: -.068, st: -.527, np: -.369, hp: -.576, hy: -.241, hr: -.342, tp: -.176, tc: .268, tt: -.128, ty: -.075, tw: .4, f: [[.115, .055, .215, -1.5, 0], [.135, -.020, .200, -1.5, 0], [-.150, .105, .205, -.9, 0], [-.115, -.050, .225, -.9, 0]] }),
  land: pose({ px: .02, pz: .190, pp: -.34, sa: .22, np: .22, hp: .10, tp: -.35, tc: -.10, tt: .3, f: [[.130, .036, 0, 0], [.122, -.036, 0, 0], [-.060, .040, .020, .1], [-.070, -.040, .025, .1]] })
};
const UP_ = v3(), OUT_ = v3(), TOPF = REST[3] ? -(REST[3].z - .160) : -.05, HOLD = v3(), POLE = v3(), A = v3(), B = v3(), C = v3(), D = v3(), P_ = v3(), X = v3(), Y = v3(), Z = v3(), M = new T.Matrix4(), Q1 = quat(), Q2 = quat();
/** how far (in radians) that skin follows the upper and the lower bone: at first all the way, in the end no further than this */
const QI = quat(), SLIDE = [[0, .26, .52], [1, .22, .40]], SLIDF = [[0, .30, .55], [1, .22, .42]];
const frame = (out, d, n) => { X.copy(d).normalize(); Y.copy(n).addScaledVector(X, -n.dot(X)).normalize(); Z.crossVectors(X, Y); return out.setFromRotationMatrix(M.makeBasis(X, Y, Z)); };
/** elbow or knee: a -> ? -> c, bending toward `pole` */
function knee(a, c, l1, l2, pole, out, n) { D.subVectors(c, a); let d = D.length(); const mx = (l1 + l2) * .9985; D.divideScalar(d || 1); if (d > mx) { d = mx; c.copy(a).addScaledVector(D, d); } d = max(d, abs(l1 - l2) + 1e-4); const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = min(.056, Math.sqrt(max(0, l1 * l1 - x * x))); P_.copy(pole).addScaledVector(D, -pole.dot(D)).normalize(); out.copy(a).addScaledVector(D, x).addScaledVector(P_, h); n.crossVectors(D, P_); return out; }
/** A knee or an elbow never comes up through his back.  If the way it wants to bend would lift it above `top` (measured from joint `o`, along `up`), it swings out to the side instead, as far as it must.
 *  was: how far out it swung a moment ago; k_: how much of the way it can go from there in one step.  Returns how far out it is now */
function under(a, k, c, n, o, up, out, top, was, k_) {
  D.subVectors(c, a).normalize(); const x = P_.subVectors(k, a).dot(D); HOLD.copy(a).addScaledVector(D, x); P_.subVectors(k, HOLD); const h = P_.length(); if (h < 1e-5) return was; P_.divideScalar(h); Y.crossVectors(D, P_); const z0 = X.subVectors(HOLD, o).dot(up), A_ = h * P_.dot(up), sg = Y.dot(out) >= 0 ? 1 : -1, B_ = h * Y.dot(up) * sg; let f = 0;
  // from straight on (0) to straight out (1.75), the first angle that is low enough
  if (z0 + A_ > top) { f = 1.75; for (let i = 1; i <= 14; i++) { const t = i * .125; if (z0 + A_ * cos(t) + B_ * sin(t) <= top) { f = t; break; } } }
  f = was + (f - was) * k_; if (f < 1e-3) return f; k.copy(HOLD).addScaledVector(P_, h * cos(f)).addScaledVector(Y, h * sin(f) * sg); P_.subVectors(k, HOLD).normalize(); n.crossVectors(D, P_); return f;
}
const legRest = (a, b, c) => { const d = c.clone().sub(a).normalize(), p = b.clone().sub(a), h = p.clone().addScaledVector(d, -p.dot(d)).normalize(), n = v3().crossVectors(d, h); return { l1: a.distanceTo(b), l2: b.distanceTo(c), f1: frame(quat(), b.clone().sub(a), n).invert(), f2: frame(quat(), c.clone().sub(b), n).invert() }; };
export class Rig {
  constructor() { this.pos = REST.map(p => p.clone()); this.rot = REST.map(() => quat()); this.m = new Float32Array(NB * 12); this.head = new T.Matrix4(); this.lag = Array.from({ length: 10 }, () => [0, 0]); this.puff = .022; this.sw = [0, 0, 0, 0]; this.X = LEGS.map(n => (n[0] === 'H' ? ['xu', 'xl'] : ['yu', 'yl']).map(k => BI[k + n[1]]));
    this.L = LEGS.map((n, i) => { const h = i > 1, s = side[i], t = n[1], g = q => v3(q[0], q[1] * s, q[2]); return h ? { i: ['hu', 'hl', 'hm', 'hp'].map(k => BI[k + t]), ...legRest(g(HI.hip), g(HI.kn), g(HI.hk)), a: g(HI.hip), end: g(HI.hk).sub(g(HI.ball)), ball: HI.ball[2] } : { i: ['fu', 'fl', 'fp'].map(k => BI[k + t]), ...legRest(g(FR.sh), g(FR.el), g(FR.wr)), a: g(FR.sh), end: g(FR.wr).sub(g(FR.ball)), ball: FR.ball[2], wr: g(FR.wr).sub(g(FR.ball)) }; }); }
  joint(i, par, yaw, pitch, roll) { const { pos, rot } = this; rot[i].copy(rot[par]).multiply(turn(Q1, yaw, pitch, roll)); pos[i].copy(REST[i]).sub(REST[par]).applyQuaternion(rot[par]).add(pos[par]); }
  /** bones for this pose, in her own frame; t only moves breath and tail */
  solve(p, t = 0, dt = 0, yawRate = 0) {
    const { pos, rot } = this, br = sin(t * 1.9) * .5 + .5; pos[0].set(REST[0].x + p.px, 0, p.pz); turn(rot[0], p.py, p.pp, p.pr);
    this.joint(1, 0, p.sl * .30, p.sa * .30, p.st * .30); this.joint(2, 1, p.sl * .35, p.sa * .35, p.st * .35); this.joint(3, 2, p.sl * .35, p.sa * .35, p.st * .35);
    // the neck takes its share of wherever the head is looking
    const lz = p._hp || 0; this.joint(4, 3, p.hy * .42, p.np + p.hp * .25 + lz * .40 + (p._n || 0), 0); this.joint(5, 4, p.hy * .58 + (p._y || 0), p.hp * .75 + lz * .60 + (p._q || 0), p.hr + (p._tl || 0) + (p._r || 0));
    // tail: a slow wave, dragging behind when she turns
    const lg = this.lag, fk = exp(-(((t % 6.3) - 1.2) ** 2) * 5) * sin(t * 8) * p.tw; for (let i = 0; i < 10; i++) { const k = dt ? 1 - exp(-dt * (9 - .55 * i)) : 1; lg[i][0] += ((i ? lg[i - 1][0] : -yawRate * .20) - lg[i][0]) * k; lg[i][1] += ((i ? lg[i - 1][1] : clamp((p._vz || 0) * .050, -.10, .10)) - lg[i][1]) * k; const w = p.tw * (.03 + .020 * i); this.joint(6 + i, i ? 5 + i : 0, (i > 6 ? fk * .26 : 0) + (i < 1 ? p.ty * .24 : p.ty * .0845) + (p.tx || 0) * (i < 3 ? .20 : .10) + w * sin(t * 1.5 - i * .55) * .9 + lg[i][0] * .55, i < 1 ? p.tp + (p.tz || 0) : (i < 5 ? p.tc / 4 : p.tt / 5) + w * .35 * sin(t * 1.1 - i * .5) + lg[i][1], 0); }
    for (let i = 0; i < 4; i++) {
      const L = this.L[i], h = i > 1, par = h ? 0 : 3, f = p.f[i], a = L.i, pr = f[3]; HOLD.copy(L.a).sub(REST[par]); if (!h && p.sc) { const d = clamp((f[0] - .106) / .15, -1, 1); HOLD.x += .020 * d * p.sc; HOLD.z += ((.010 + .012 * (p._bl || 0)) * (1 - d * d) * mix(1, -.5, S3(.002, .022, f[2])) - .003) * p.sc; } pos[a[0]].copy(HOLD).applyQuaternion(rot[par]).add(pos[par]); C.set(f[0], f[1], f[2] + L.ball); const yw = f[4] || 0;
      turn(Q2, yw, pr, 0); A.copy(L.end).applyQuaternion(Q2).add(C); B.set(h ? 1 : -1, 0, h ? .35 : -.15).applyQuaternion(rot[par]); if (h) B.y += .25 * side[i]; else B.y += .10 * side[i];
      // a shoulder blade is held by muscle only: when the leg is at full stretch it slides toward the foot, so the paw still gets there
      { D.subVectors(A, pos[a[0]]); const d = D.length(), e = d - (L.l1 + L.l2) * .992; if (e > 0) pos[a[0]].addScaledVector(D, min(e, h ? .008 : .024) / d); }
      const n = v3(), lo = h ? .030 : .026; knee(pos[a[0]], A, L.l1, L.l2, B, pos[a[1]], n);
      // lying down, an elbow or a knee rests on the ground beside him; it does not go through it
      if (pos[a[1]].z < lo && p.pz < .17) { HOLD.copy(A); for (let q = 1; q <= 8 && pos[a[1]].z < lo; q++) { POLE.set(0, side[i], .55).applyQuaternion(rot[par]).multiplyScalar(q / 8 * 1.6).add(B); A.copy(HOLD); knee(pos[a[0]], A, L.l1, L.l2, POLE, pos[a[1]], n); } }
      if (p.sc > .01) this.sw[i] = under(pos[a[0]], pos[a[1]], A, n, pos[par], UP_.set(0, 0, 1).applyQuaternion(rot[par]), OUT_.set(0, side[i], 0).applyQuaternion(rot[par]), mix(.1, h ? -.006 : TOPF, p.sc), this.sw[i], dt ? 1 - exp(-dt * 26) : 0); else this.sw[i] = 0;
      D.subVectors(pos[a[1]], pos[a[0]]); rot[a[0]].copy(frame(Q1, D, n)).multiply(L.f1); D.subVectors(A, pos[a[1]]); rot[a[1]].copy(frame(Q1, D, n)).multiply(L.f2);
      pos[a[2]].copy(A); rot[a[2]].copy(Q2); if (h) { pos[a[3]].copy(L.end).negate().applyQuaternion(Q2).add(A); turn(rot[a[3]], yw, pr > 0 ? 0 : pr * .55, 0); }
    }
    // loose skin: a leg that only walks takes it along; one that folds or reaches far slides on underneath it
    for (let i = 0; i < 4; i++) { const h = i > 1, par = h ? 0 : 3, a = this.L[i].i, x = this.X[i], q = QI.copy(rot[par]).invert(); for (const [j, a0, a1] of h ? SLIDE : SLIDF) { Q1.copy(q).multiply(rot[a[j]]); if (Q1.w < 0) Q1.set(-Q1.x, -Q1.y, -Q1.z, -Q1.w); const g = 2 * Math.acos(min(1, Q1.w)), t = g <= a0 ? 1 : (a0 + (a1 - a0) * (1 - exp(-(g - a0) / (a1 - a0)))) / g; rot[x[j]].copy(rot[par]).multiply(Q2.identity().slerp(Q1, mix(1, t, clamp(p.sc || 0)))); } pos[x[0]].copy(pos[a[0]]); pos[x[1]].copy(REST[a[1]]).sub(REST[a[0]]).applyQuaternion(rot[x[0]]).add(pos[x[0]]); }
    this.br = br; return this;
  }
  /** put every bone into the world; rows of 3x4 matrices for the shaders */
  world(W) { const m = this.m, e = W.elements; for (let i = 0; i < NB; i++) { const q = this.rot[i], p = this.pos[i], r = REST[i]; M.makeRotationFromQuaternion(q); const o = M.elements; X.set(p.x - (o[0] * r.x + o[4] * r.y + o[8] * r.z), p.y - (o[1] * r.x + o[5] * r.y + o[9] * r.z), p.z - (o[2] * r.x + o[6] * r.y + o[10] * r.z)); if (i > 0 && i < 4) { const g = 1 + this.puff * (i < 3 ? 1 : .6) * (this.br - .4), h = 1 + (g - 1) * .3; for (const j of [4, 5, 6, 8, 9, 10]) o[j] *= g; X.set(p.x - (o[0] * r.x + o[4] * r.y + o[8] * r.z), p.y - (o[1] * r.x + o[5] * r.y + o[9] * r.z), p.z - (o[2] * r.x + o[6] * r.y + o[10] * r.z)); } M.setPosition(X); if (i === 5) this.head.multiplyMatrices(W, M); for (let k = 0; k < 3; k++) for (let c = 0; c < 4; c++) m[i * 12 + k * 4 + c] = e[k] * o[c * 4] + e[4 + k] * o[c * 4 + 1] + e[8 + k] * o[c * 4 + 2] + (c === 3 ? e[12 + k] : 0); } return m; }
  /** where a point of her resting body is now, in her own frame */
  at(bone, p, out = v3()) { const i = BI[bone]; return out.set(...p).sub(REST[i]).applyQuaternion(this.rot[i]).add(this.pos[i]); }
}
