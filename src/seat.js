// The window where he sleeps before any of it begins: a knitted throw on the sill, a candle by his nose, small lights along the glass, and big slow snow behind it.
import * as T from 'three';
import { Geo, rng, PI, TAU, cos, sin, abs, min, max, clamp, mix, S3, linspace, smoothPath } from './lib.js';
import { mat, u, V3 } from './gfx.js';
import { Sprites } from './sprites.js';
import { WX, WZ0, Y1, LIVE } from './room.js';
import { KNIT } from './house.js';
import { paint } from './extras.js';
import * as P from './props.js';
import { mesh } from './build.js';
/** where the candle burns */
export const CANDLE = [1.523, 1.462, WZ0 + .086];
export class Seat {
  constructor() {
    this.g = new T.Group(); this.g.name = 'seat'; this.k = u(1); const add = (g, m) => { const o = mesh(g, m); this.g.add(o); return o; }, r = rng(23), z0 = WZ0 + .0065;
    // the throw: flat on the sill, over its edge, and down, with the folds that hanging gives it
    const xa = 1.395, xb = 2.20, nx = 100, S1 = .188, rd = .011, S2 = S1 + rd * PI / 2, L = S2 + .150, ny = 46, hang = x => .010 * sin(x * 31 + .8) + .006 * sin(x * 57 + 2) + .004 * sin(x * 103);
    const at = (x, s) => { const f = clamp((s - S1) / .10), hem = .010 * sin(x * 9 + 1); if (s < S1) return [x + .004 * sin(s * 40 + x * 9), 1.612 - s, z0 + .0030 * (1 + sin(x * 23 + s * 31)) * S3(0, .03, s) * S3(S1, S1 - .04, s) + .010 * Math.exp(-(((x - 1.47 - s * .5) / .012) ** 2)) * S3(S1, S1 - .06, s)]; if (s < S2) { const a = (s - S1) / rd; return [x, 1.424 - rd * sin(a), z0 - rd * (1 - cos(a))]; } const t = (s - S2) / (L - S2); return [x + .012 * t * sin(x * 19), 1.424 - rd - .004 - (hang(x) + .012) * S3(0, .55, t) * f, z0 - rd - (s - S2) * (1 + .07 * hem * 10)]; };
    const g = new Geo(); g.grid(ny, nx, (i, j) => at(mix(xa, xb, j / (nx - 1)), L * i / (ny - 1)), { a: (i, j) => [mix(xa, xb, j / (nx - 1)) * 4.2, L * i / (ny - 1) * 2.0, 0, 0], flip: true }); this.throw = add(g, mat({ surf: KNIT('.70,.62,.52') }));
    // its fringe, knotted
    const f = new P.Kit(); for (let k = 0; k < 40; k++) { const x = mix(xa + .008, xb - .008, k / 39), b = at(x, L), l = r.u(.030, .038); for (let q = 0; q < 3; q++) f.Y([[b[0] + (q - 1) * .0016, b[1], b[2] + .003], [b[0] + (q - 1) * .0030 + r.n(0, .001), b[1] - .001, b[2] - l * .45], [b[0] + (q - 1) * .0052 + r.n(0, .003), b[1] + r.n(0, .002), b[2] - l]], [.0021, .0020, .0010], [.72, .63, .52], 0, 5); f.O([b[0], b[1] - .001, b[2] - .004], .0042, [.72, .63, .52], 0, 1); }
    // the candle in its glass, and a saucer under it
    const [cx, cy, cz] = CANDLE, zb = z0 + .004; f.L([0, .036, .041, .042, .040, 0], [0, 0, .004, .0065, .0055, .004], [cx, cy, zb], P.C.brass, 2, 40); f.L([0, .0255, .0265, .0262, .0245, 0], [0, 0, .002, .044, .0452, .0385], [cx, cy, zb + .0045], [.95, .72, .42], 1, 34); f.Y([[cx, cy, zb + .042], [cx + .0008, cy, zb + .0555]], .0009, P.C.black, 0, 5); add(f, paint());
    const fl = new Geo(), fz = zb + .049; fl.lathe([0, .0030, .0043, .0040, .0026, .0010, 0], [0, .0028, .0075, .0130, .0200, .0262, .0290], [0, 0, 0], 18, [0, 0, 0, 0]); this.fire = add(fl, mat({ cast: false, defs: { FLAT: 1 }, uni: { uSe: this.k }, head: 'uniform float uSe;', surf: 's.alb=vec3(0);s.sp=0.;float z=sat(vO.z/.029);s.em=mix(mix(vec3(.30,.42,1.6),vec3(6.,2.6,.62),ss(.06,.30,z)),mix(vec3(13.,7.6,2.6),vec3(7.,2.9,.50),z),ss(.18,.42,z))*uSe;' })); this.fire.position.set(cx + .0008, cy, fz); this.top = [cx, cy, fz + .012];
    // small warm lights: a string that lies along the foot of the glass and climbs the middle bar
    const Q = smoothPath([[1.30, 1.590, z0 + .010], [1.40, 1.602, z0 + .006], [1.50, 1.588, z0 + .009], [1.60, 1.600, z0 + .006], [1.70, 1.596, z0 + .012], [1.732, 1.594, z0 + .10], [1.768, 1.594, z0 + .20], [1.734, 1.594, z0 + .30], [1.766, 1.594, z0 + .40], [1.735, 1.594, z0 + .50], [1.765, 1.594, z0 + .60], [1.736, 1.594, z0 + .72], [1.764, 1.594, z0 + .84], [1.74, 1.594, z0 + .98]], 160), w = new P.Kit(); w.Y(Q, .0011, [.015, .030, .018], 0, 4); add(w, paint()); const B = [], C = []; for (let i = 4; i < Q.length; i += 7) { const q = Q[i]; B.push([q[0] + r.n(0, .003), q[1] - .004, q[2] + r.n(.003, .002), .0036 * r.u(.85, 1.15)]); const k = r.u(.75, 1.25); C.push([24 * k, 13.2 * k, 5.0 * k, i]); } this.bulbs = new Sprites(B, C, { twinkle: .16, halo: 5.2, glow: this.k, order: 6 }); this.g.add(this.bulbs.o); this.halo = new Sprites([[...this.top, .013]], [[5.2, 2.5, .75, 0]], { twinkle: 0, halo: 6.5, glow: this.k, order: 7 }); this.g.add(this.halo.o);
    // snow close to the glass, large and slow
    const n = this.n = 54; this.fk = Array.from({ length: n }, () => [r(), r(), r(), r.u(.045, .085), r.u(.012, .035), r.u(.4, 1.1), r() * TAU]); this.snow = new Sprites(this.fk.map(() => [0, 0, -9, r.u(.0026, .0058)]), this.fk.map(() => { const k = r.u(.45, 1.1); return [.62 * k, .74 * k, 1.05 * k, 0]; }), { twinkle: 0, halo: 1.7, glow: LIVE.out, order: -3 }); this.g.add(this.snow.o);
  }
  tick(dt, t) {
    const c = 1 + .07 * sin(t * 9.1) + .05 * sin(t * 14.7 + 1) + .05 * sin(t * 3.3 + 2); this.fk_ = c; this.fire.scale.set(1 + .05 * sin(t * 7), 1 + .05 * sin(t * 6.1 + 1), .92 * c + .08); this.fire.rotation.set(.05 * sin(t * 2.7), .07 * sin(t * 1.9 + 1), 0); this.halo.iC.array.set([5.2 * c, 2.5 * c, .75 * c, 0]); this.halo.iC.needsUpdate = true;
    if (!this.snow.o.visible) return; const a = this.snow.iP.array; for (let i = 0; i < this.n; i++) { const q = this.fk[i]; a[4 * i] = 1.05 + 1.35 * q[0] + q[4] * sin(q[5] * t + q[6]); a[4 * i + 1] = Y1 + .13 + .75 * q[1] * q[1] + .5 * q[4] * cos(q[5] * t * .8 + q[6] * 2); a[4 * i + 2] = WZ0 - .1 + (((q[2] - q[3] * t / 1.5) % 1) + 1) % 1 * 1.5; } this.snow.iP.needsUpdate = true;
  }
}
