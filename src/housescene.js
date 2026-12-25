// The house, lit and ready to walk about in.
import * as T from 'three';
import { Geo, rng, PI, TAU, cos, sin, abs, min, max, exp, hypot, clamp, mix, S3 } from './lib.js';
import { G, u, V3, V4, mat, baked } from './gfx.js';
import { LIVE, TX, TY, FX, WX, X0, X1, Y0, Y1, ZC, flicker } from './room.js';
import { GL } from './extras.js';
import { buildHouse, houseTop, BED } from './house.js';
import { Lit, Field, mesh } from './build.js';
import { needles } from './needles.js';
import { Sprites } from './sprites.js';
import { tile, BOARDS, CARPET } from './paint.js';
import { Solid, Thing } from './solid.js';
import { Laptop } from './laptop.js';
import { steam } from './cozy.js';
export const b64 = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
export function light(name) { const d = window.LIGHT && window.LIGHT[name]; if (!d) return null; if (!d.ready) { d.L = b64(d.L); const t = b64(d.T), q = new Uint8Array(d.n * 4); for (let i = 0; i < d.n; i++) { q[4 * i] = t[3 * i]; q[4 * i + 1] = t[3 * i + 1]; q[4 * i + 2] = t[3 * i + 2]; q[4 * i + 3] = 255; } d.T = q; const f = new Int16Array(b64(d.F).buffer), k = d.fs / 32767; d.F = Float32Array.from(f, v => v * k); d.ready = 1; d.field = new Field(d.F, d.lo, d.PN, d.st); d.C = d.col.map(c => V3(...c)); } return d; }
export const picture = src => new Promise(ok => { const im = new Image(); im.onload = () => { const t = new T.Texture(im); t.colorSpace = T.NoColorSpace; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; ok(t); }; im.onerror = () => ok(null); im.src = src; });
const K1 = 36 / (PI * PI);
/** the ends of the rug: knotted tassels of soft wool lying on the boards, lit like the threads they replace */
function tassels(o) {
  const G0 = o.geometry, P0 = G0.attributes.position, L0 = G0.attributes.aL, T0 = G0.attributes.aT, g = new Geo(), r = rng(15), own = []; if (!L0) return; const side = [[], []]; for (let i = 0; i < P0.count; i++) side[P0.getX(i) > .25 ? 1 : 0].push([P0.getY(i), i]); side.forEach(s => s.sort((a, b) => a[0] - b[0])); const near = (s, y) => { const l = side[s]; let a = 0, b = l.length - 1; while (b - a > 1) { const m = a + b >> 1; l[m][0] < y ? a = m : b = m; } return l[a][1]; };
  for (let s = 0; s < 2; s++) for (let k = 0; k < 92; k++) {
    const d = s ? 1 : -1, y0 = -1.05 - .94 + 1.88 * k / 91, x0 = .25 + d * 1.444, lean = .10 * sin(k * .37) + r.n(0, .07), L = r.u(.052, .066), n0 = g.p.length / 3;
    g.tube([[x0 - d * .004, y0, .009], [x0 + d * .006, y0, .0085], [x0 + d * .013, y0 + lean * .01, .0065]], [.0032, .0046, .0036], 7, { a: [.92, 0, 0, 0] });
    for (let q = 0; q < 9; q++) { const f = (q / 8 - .5) * 2, wv = r() * 6, w = .0012, ln = L * r.u(.82, 1.08), z = .0026 + .0028 * r(); g.grid(2, 6, (a, j) => { const t = j / 5, y = y0 + lean * (.013 + ln * t) + f * (.0028 + .0075 * t ** 1.3) + .0022 * sin(t * 5 + wv) * t; return [x0 + d * (.012 + ln * t * (1 - .06 * f * f)), y + (a - .5) * 2 * w * (1 - .45 * t), z + .0042 * (1 - t) ** 2 + .0010 * sin(t * 7 + wv)]; }, { a: (a, j) => [.80 + .20 * (j / 5) + .06 * r(), a - .5, 0, 0], flip: d > 0 }); }
    const n1 = g.p.length / 3; for (let i = n0; i < n1; i++) own.push(near(s, g.p[3 * i + 1]));
  }
  const G1 = g.geo(), c = own.length, a = new Uint8Array(4 * c), t = new Uint8Array(4 * c); own.forEach((j, i) => { for (let q = 0; q < 4; q++) { a[4 * i + q] = L0.array[4 * j + q]; t[4 * i + q] = T0.array[4 * j + q]; } }); G1.setAttribute('aL', new T.BufferAttribute(a, 4, true)); G1.setAttribute('aT', new T.BufferAttribute(t, 4, true)); o.geometry = G1;
}
export class House {
  constructor(view) { this.view = view; this.sc = new T.Scene(); this.name = 'house'; this.now = { lamp: 1, fire: 1, tree: 1, moon: 1, star: 1 }; this.goal = { ...this.now }; this.train = 1; this.ts = 0; this.up = houseTop(); }
  async build(step = async () => { }, base = 'light/') {
    const D = this.D = buildHouse(), sc = this.sc, V = this.view, d = this.light = light('house'); await step(.35); const lit = d && new Lit(d); if (d && D.still.reduce((a, o) => a + o.geometry.attributes.position.count, 0) !== d.nv) console.log('light does not match the room', D.still.reduce((a, o) => a + o.geometry.attributes.position.count, 0), d.nv);
    for (const o of D.still) { lit && lit.give(o); o.frustumCulled = false; if (o.userData.n === 'fringe') tassels(o); } const n = D.list.shoots.reduce((a, g) => a + g.userData.shoots.P.length, 0), nl = lit ? lit.next(n) : null; await step(.45);
    this.green = needles(D.list.shoots.map(g => ({ P: g.userData.shoots.P, M: g.matrixWorld, bulbs: g.userData.shoots.bulbs })), nl, { glow: LIVE.tree, cast: u(.0017) }); D.list.shoots.forEach(g => g.parent.remove(g)); await step(.60);
    const boards = tile(V, 2048, 2048, BOARDS), rug = tile(V, 1024, 1024, CARPET, { wrap: T.MirroredRepeatWrapping }), [la, lb] = await Promise.all([picture(d && d.A || base + 'house-a.jpg'), picture(d && d.B || base + 'house-b.jpg')]), map = { uLA: u(la), uLB: u(lb), uLr: u(V4(X0, Y0, 1 / (X1 - X0), 1 / (Y1 - Y0))) }; await step(.75);
    D.floor.material = mat({ defs: { MAP: 1, UNDER: 1 }, uni: { ...map, uFA: u(boards.a), uFN: u(boards.n) }, head: 'uniform sampler2D uFA,uFN;', surf: 'vec2 q=vP.xy;float r=q.y/.165,row=floor(r),h=h11(row+3.);vec2 k=vec2(1./1.9,1./1.98),uv=vec2(q.x*k.x+h*3.7,(floor(h*12.)+fract(r))/12.),dx=dFdx(q)*k,dy=dFdy(q)*k;vec4 a=textureGrad(uFA,uv,dx,dy);vec3 m=textureGrad(uFN,uv,dx,dy).xyz*2.-1.;s.alb=a.rgb*a.rgb;s.ro=a.a;s.N=normalize(vec3(m.xy,m.z));' }); D.floor.renderOrder = -20;
    D.rug.material = mat({ defs: { MAP: 1, UNDER: 1 }, uni: { ...map, uFA: u(rug.a), uFN: u(rug.n) }, head: 'uniform sampler2D uFA,uFN;', surf: 'vec2 uv=vO.xy/vec2(1.45,.95);vec4 a=texture(uFA,uv);vec3 m=texture(uFN,uv).xyz*2.-1.;s.alb=a.rgb*a.rgb;s.ro=.95;s.sp=.15;s.sheen=.35;s.N=normalize(vec3(m.xy*sign(sin(uv*3.14159+1e-4))*1.,m.z));' }); D.rug.renderOrder = -10;
    for (const o of [D.bed, D.throw, ...D.still.filter(o => ['slate', 'velvet', 'card', 'paper'].includes(o.userData.n))]) if (o.geometry.attributes.aL) o.material = baked(o.material, { UNDER: 1 });
    // small lights, and the same lights lying in the polish of the floor
    this.spr = []; const S = (l, o, M) => { const P = l.P.map(p => { const v = V3(p[0], p[1], p[2]); M && v.applyMatrix4(M); return [v.x, v.y, v.z, p[3] * .82]; }), s = new Sprites(P, l.C, o); sc.add(s.o); this.spr.push(s); return P; }, [tree, garl, cand, snow, gr2, coz] = D.lights, TM = new T.Matrix4().makeTranslation(TX, TY, 0), TP = S(tree, { glow: LIVE.tree }, TM); S(garl, { glow: LIVE.garl }); S(gr2, { glow: LIVE.garl }); S(coz, { glow: LIVE.garl, twinkle: .12 }); this.steam = steam(D.cozy.steam); sc.add(this.steam); S(cand, { glow: LIVE.garl, twinkle: .1, halo: 5 }); this.refl = new Sprites(TP, tree.C.map(c => c.map((v, i) => i < 3 ? v * .5 : v)), { glow: LIVE.tree, flip: true }); sc.add(this.refl.o); this.snow = new Sprites(snow.P.map((p, i) => [0, 0, 0, D.fl.p[i][7]]), snow.C, { glow: LIVE.out, halo: 1.6, twinkle: 0 }); this.fl = D.fl; sc.add(this.snow.o);
    sc.add(D.sc, this.green); D.sc.traverse(o => { o.frustumCulled = false; }); D.pane.renderOrder = 5; D.flame.renderOrder = 4; await step(.85);
    // what moves takes its light from the air round it
    this.movers = []; const own = (o, at) => { const sh = Array.from({ length: 4 }, () => V3()), un = { uSH: u(sh) }, M = new Map(); o.forEach(q => q.traverse(x => { if (x.isMesh && x.material.userData.o) { let m = M.get(x.material); if (!m) { const src = x.material.userData.o; M.set(x.material, m = mat({ ...src, uni: { ...src.uni, ...un } })); } x.material = m; } })); this.movers.push({ sh, at }); }; own(D.cars, () => D.cars[2].getWorldPosition(this._t ||= V3())); for (const k of ['soldier', 'globe', 'mouse']) own([D[k]], () => D[k].getWorldPosition(D[k]._w ||= V3()));
    { const l = this.lap = new Laptop(); l.g.rotation.z = PI; sc.add(l.g); l.g.updateMatrixWorld(true); l.g.traverse(o => { o.frustumCulled = false; }); own([l.g], () => l.g.position); }
    this.S = this.solid(); this.lamps(0, true); this.env(); await step(1); return this;
  }
  /** the room as something to bump into, made from the room as it is drawn */
  solid(after = false) {
    const D = this.D, S = new Solid([X0 - .1, Y0 - .15, -.025], [X1 + .1, Y1 + .15, 2.5], .025), no = new Set([D.floor, D.flame, D.bed, D.soldier, D.globe, D.mouse, ...D.out, ...(after ? [D.pane, D.tree.star] : D.cars)]); D.pane.userData.solid = 1;
    S.add(D.sc, o => { if (o.userData.n === 'flameC') return true; for (let q = o; q; q = q.parent) if (no.has(q)) return true; return false; }).add(this.green).add(this.lap.g);
    // the cushion gives under him
    D.bed.position.z = -.028; S.add(D.bed); D.bed.position.z = 0; D.bed.updateMatrixWorld(true);
    S.floor(0).out((x, y) => x < X0 || x > X1 || y < Y0 || y > Y1 + .09).fill(-.3, -2.4, 1.5).done(); this.things ||= { soldier: new Thing(D.soldier), globe: new Thing(D.globe) }; S.dyn = Object.values(this.things); if (!after) this.cars = D.cars.map(o => new Thing(o)); return S;
  }
  /** what shiny things see */
  env() { const c = this.cube ||= new T.WebGLCubeRenderTarget(128, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), k = this.cc ||= new T.CubeCamera(.05, 60, c), at = [.35, -1.35, .75]; k.position.set(...at); k.updateMatrixWorld(true); G.uEnvK.value = 0; G.uPx.value = .012; const hid = [this.D.floor, this.green, ...this.spr.map(s => s.o)]; G.uEye.value.set(...at); this.D.pane.visible = false; k.update(this.view.r, this.sc); this.D.pane.visible = true; this.useEnv(); }
  useEnv() { G.uEnv.value = this.cube.texture; G.uEnvP.value.set(.35, -1.35, .75, 1); G.uEnv0.value.set(X0, Y0, 0); G.uEnv1.value.set(X1, Y1, ZC); G.uEnvK.value = 1; G.uFog.value.set(0, 0, 0, 0); }
  lamps(dt, now = false) { const n = this.now, k = now ? 1 : 1 - exp(-dt * 3.5); for (const q in n) n[q] += (this.goal[q] - n[q]) * k; const f = n.fire * flicker(G.uT.value), C = this.light ? this.light.C : [V3(.5, .3, .15), V3(1, .5, .2), V3(1, .6, .3), V3(.3, .35, .5)], g = G.uG.value; g[0].copy(C[0]).multiplyScalar(n.lamp * 1.45); g[1].copy(C[1]).multiplyScalar(f); g[2].copy(C[2]).multiplyScalar(n.tree * .42); g[3].copy(C[3]).multiplyScalar(n.moon * .55); LIVE.lamp.value = n.lamp; LIVE.fire.value = f; LIVE.tree.value = n.tree; LIVE.garl.value = n.tree * .9 + .1; LIVE.star.value = 1.15 * n.star; GL.uEm.value = .15 + .85 * n.tree; this.str = [n.lamp * 1.45, f, n.tree * .42, n.moon * .55]; this.fk = f; }
  /** light round a point */
  around(p, sh) { const C = this.light.C, g = G.uG.value; this._g ||= C.map(() => V3()); for (let i = 0; i < 4; i++) this._g[i].setScalar(this.str[i]); return this.light.field.at(p, this._g, sh); }
  tick(dt, t, cat) {
    this.lamps(dt); this.lap.tick(dt); const D = this.D; if (this.light) { this.around(V3(cat.x, cat.y, cat.z + .2), G.uSH.value); for (const m of this.movers) this.around(m.at(), m.sh); } const f = this.fk, n = this.now; G.uKL.value[0].set(FX + .03 * sin(t * 9), Y1 - .42, .36, .24); G.uKC.value[0].set(K1 * f * .5, K1 * .22 * f, K1 * .07 * f); G.uKL.value[1].set(2.52, .86, 1.15, .12); G.uKC.value[1].set(.62 * n.lamp, .38 * n.lamp, .20 * n.lamp); G.uKL.value[2].set(TX, TY, 1.0, .5); G.uKC.value[2].set(.9 * n.tree, .54 * n.tree, .24 * n.tree); G.uKd.value = .22; G.uCk.value.set(FX, Y1 - .42, .36, .16); G.uCkC.value.copy(G.uKC.value[0]).multiplyScalar(2);
    this.go = (this.go ?? 1) + ((this.wait ? 0 : 1) - (this.go ?? 1)) * (1 - exp(-dt * (this.wait ? 16 : 2.2))); this.ts += dt * this.train * this.go * .23; if (!this.derail) D.trainAt(this.ts / .23); const q = this.fl, a = this.snow.iP.array; q.p.forEach((s, i) => { a[4 * i] = q.lo[0] + s[0] * q.sz[0] + s[4] * sin(s[5] * t * 2 + s[6]); a[4 * i + 1] = q.lo[1] + s[1] * q.sz[1] + s[4] * cos(s[5] * t * 1.7 + s[6] * 2); a[4 * i + 2] = q.lo[2] + (((s[2] - s[3] * t / q.sz[2]) % 1) + 1) % 1 * q.sz[2]; }); this.snow.iP.needsUpdate = true;
  }
}
