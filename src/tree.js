// A fir, needle by needle, and what hangs on it.
import { T, Geo, rng, PI, TAU, cos, sin, abs, min, max, exp, hypot, clamp, mix, S3, interp, add, sub, mul, dot, cross, len, norm, linspace, smoothPath, xform, starGeo } from './lib.js';
import { mat, U } from './engine.js';
const u = v => ({ value: v });
/** one shoot: needles all round a twig, x along it */
function twig(seed, { L = .125, nn = 118, fine = false, k: fat = 1, far = false } = {}) {
  const r = rng(seed), g = new Geo(), bend = r.u(-.10, .18), ax = x => [x, 0, bend * x * x / L * 1.2];
  for (let i = 0; i < nn; i++) {
    const x = L * ((i + .5) / nn) ** .94, side = i % 2 ? 1 : -1; let a = side * r.n(1.05, .42); if (r() < .16) a = r.u(-3.1, 3.1); const ln = .0205 * (1 - .45 * (x / L) ** 5) * (.35 + .65 * min(1, x / L * 7)) * r.u(.8, 1.12), f = r.n(.92, .14), d = norm([cos(f), sin(f) * sin(a), sin(f) * cos(a) * .72 + .10]), up = norm(add([0, 0, 1], d, -d[2])), s = cross(d, up), w = .00092 * fat * r.u(.85, 1.2), p0 = add(ax(x), d, .0008), tone = .25 + .2 * x / L + r.u(-.08, .08), sag = r.u(.6, 1.4), at = t => add(add(p0, d, ln * t), up, ln * (.10 * t - .16 * t * t) * sag);
    if (far && i % 4 === 3) continue; if (fine) { const T_ = [[0, .5], [.42, 1.05], [1, .1]]; let q = null; for (const [t, ww] of T_) { const c = at(t), l = add(add(c, s, -w * ww), up, w * .35 * ww), R = add(add(c, s, w * ww), up, w * .35 * ww), k = [g.v(l, norm(add(up, s, -.5)), [tone + .55 * t, t, 0, 0]), g.v(c, up, [tone + .55 * t, t, 0, 0]), g.v(R, norm(add(up, s, .5)), [tone + .55 * t, t, 0, 0])]; if (q) { g.quad(q[0], q[1], k[1], k[0]); g.quad(q[1], q[2], k[2], k[1]); } q = k; } }
    else if (far) { const e = at(1), A = g.v(add(p0, s, -w * 1.2), norm(add(up, s, -.5)), [tone, 0, 0, 0]), B = g.v(add(p0, s, w * 1.2), norm(add(up, s, .5)), [tone + .1, .2, 0, 0]), D = g.v(e, up, [tone + .55, 1, 0, 0]); g.i.push(A, B, D); }
    else { const m = at(.45), e = at(1), A = g.v(add(p0, s, -w * .8), norm(add(up, s, -.5)), [tone, 0, 0, 0]), B = g.v(add(p0, s, w * .8), norm(add(up, s, .5)), [tone, 0, 0, 0]), C = g.v(add(m, s, w * 1.25), up, [tone + .3, .45, 0, 0]), D = g.v(e, up, [tone + .55, 1, 0, 0]); g.i.push(A, B, C, A, C, D); }
  }
  const P = linspace(-.012, L * 1.01, fine ? 9 : far ? 3 : 5).map(ax); g.tube(P, [.0016, .0007], fine ? 6 : 3, { a: [0, 0, 1, 0], cap: false }); return g.geo();
}
const TWS = {}; export const twigs = (fine, nn = 0) => TWS[fine + '|' + nn] ||= (fine ? [0, 1, 2, 3].map(i => twig(40 + i, { fine: true, nn: nn || 104 })) : [0, 1, 2, 3, 4, 5].map(i => twig(40 + i, { nn: nn || 84, k: (118 / (nn || 84)) ** .6 })));
/** the same shoots seen from afar: three needles in four, each one sliver of a triangle */
export const twigsFar = (fine, nn = 0) => { const n = nn || (fine ? 104 : 84); return TWS['far|' + fine + '|' + n] ||= (fine ? [0, 1, 2, 3] : [0, 1, 2, 3, 4, 5]).map(i => twig(40 + i, { nn: n, k: fine ? 1.3 : (118 / n) ** .6 * 1.3, far: true })); };
/** where every shoot and branch goes */
export function plan({ H = 2.25, seed = 2, dens = 1.12, zmin = .22, cull = null }) {
  const r = rng(seed), P = [], tips = [], wood = new Geo(), place = (p, d, s, roll = 0) => { if (cull && (cull(p) || cull(add(p, d, .11 * s)))) return; P.push([p, d, s, roll]); }; let h = zmin, wh = 0;
  while (h < H * .985) {
    const f = (h - zmin) / (H - zmin), R = (.92 * (1 - f) ** .80 + .045) * H / 2.12, nb = Math.round((8.2 - 2.4 * f) * Math.sqrt(dens)), a0 = wh * 2.399;
    for (let b = 0; b < nb; b++) {
      const a = a0 + b * TAU / nb + r.n(0, .13), el = interp(f, [0, .35, .8, 1], [-.10, .10, .50, .95]) + r.n(0, .05), Rb = R * r.u(.82, 1.10), hh = h + r.n(0, .018), uu = [cos(a), sin(a), 0], v = [-sin(a), cos(a), 0], cu = r.n(0, .05), path = linspace(0, 1, 9).map(q => add(add(add([0, 0, hh], uu, Rb * q * cos(el)), [0, 0, 1], Rb * (q * sin(el) + .16 * q ** 2.4 - .05 * sin(q * PI))), v, Rb * cu * q * q));
      if (cull && path.slice(2).some(q => cull(q))) continue; wood.tube(path, linspace(.0075, .0016, 9).map(q => q * (Rb / .9 + .35)), 5);
      const at = t => { const x = clamp(t) * 8, i = min(Math.floor(x), 7), k = x - i; return [[0, 1, 2].map(c => mix(path[i][c], path[i + 1][c], k)), norm(sub(path[i + 1], path[i]))]; }, ns = max(2, Math.floor(Rb / .048 * Math.sqrt(dens)));
      for (let i = 0; i < ns; i++) {
        const t = .20 + .80 * (i + .5) / ns + r.n(0, .01), [p, d] = at(t), sl = (.34 * Rb * max(0, 1 - t) ** .8 + .075) * r.u(.8, 1.15);
        for (const sd of [-1, 1]) { const sv = norm(cross([0, 0, 1], d)), g = norm(add(add(mul(d, cos(.95)), sv, sd * sin(.95)), [0, 0, r.n(.03, .10)])), m = max(1, Math.round(sl / .082)); for (let j = 0; j < m; j++) { const pp = add(p, g, sl * (j / m) * .95), gg = norm(add(add(g, d, .10 * j), [0, 0, .04 * j])); place(pp, gg, r.u(.80, 1.08) * (j < m - 1 ? .9 : 1), r.n(0, .25)); if (j < m - 1 && r() < .75) { const s2 = r() < .5 ? 1 : -1, w = norm(cross([0, 0, 1], g)), k = norm(add(add(mul(g, .62), w, s2 * .75), [0, 0, .08])); place(add(pp, g, .03), k, r.u(.62, .85), r.n(0, .3)); } } }
        if (i % 2 === 0) place(p, norm([d[0] * .8 + r.n(0, .15), d[1] * .8 + r.n(0, .15), d[2] * .8 + .6 + r.n(0, .15)]), r.u(.55, .8), r.n(0, .5));
      }
      const [p, d] = at(1); place(add(p, d, -.02), d, r.u(.95, 1.1)); tips.push([p, d, f, a]);
    } h += (.098 - .030 * f) * H / 2.12 / dens ** .35; wh++;
  }
  for (let i = 0; i < 5; i++) place([0, 0, H * .955 + i * .022], norm([cos(i * 1.9) * .45, sin(i * 1.9) * .45, 1]), .8); place([0, 0, H - .03], [0, 0, 1], 1.1); const k = H / 2.12; wood.tube(linspace(0, 1, 40).map(q => [.004 * sin(q * 9), .004 * sin(q * 7 + 1), H * .98 * q]), [.034 * k, .026 * k, .014 * k, .004 * k], 14); return { P, tips, wood, H, seed };
}
/** a string of lights wound round it */
export function string(H, n, seed = 5, zmin = .22) { const r = rng(seed); return linspace(0, 1, n).map(t => { const f = t ** .86, h = zmin + .05 + (H - zmin - .10) * f, R = (.92 * (1 - (h - zmin) / (H - zmin)) ** .80 + .045) * H / 2.12 * .86, a = TAU * 10.5 * (1 - (1 - t) ** 1.35), q = R * (1 + r.n(0, .055)); return [q * cos(a), q * sin(a), h + r.n(0, .018)]; }); }
export const BARK = `vec3 q=vO,c=mix(vec3(.040,.026,.019),vec3(.170,.118,.082),.42)*(.62+.55*vn(q*46.));float dp=length(fwidth(q)),fa=ss(.0008,.0017,dp);s.ro=.72;if(fa<1.){vec3 wq=q+(vec3(vn(q*26.),vn(q*26.+7.),vn(q*26.+13.))-.5)*vec3(.03,.03,.045);vec3 sq=wq*vec3(1.,1.,.42);vec2 vv=vor(sq*230.);float cr=ss(.0,.22,vv.y-vv.x),fi=fbm(sq*420.,3),md=fbm(sq*70.,4),li=ss(.55,.70,fbm(q*17.,4));
vec3 cc=mix(vec3(.040,.026,.019),vec3(.170,.118,.082),ss(.3,.7,md));cc=mix(cc,vec3(.105,.085,.070),vn(q*9.)*.5);cc=mix(cc,vec3(.16,.175,.12),li*ss(.42,.62,fi));cc=mix(vec3(.020,.012,.009),cc,.42+.58*cr);c=mix(cc,c,fa);s.ro=mix(.58+.3*fi,.72,fa);s.N=bump(s.G,s.P,(cr*.45+fi*.45+md*.9)*.0030*(1.-fa),1.);}s.alb=c;`;
export const BULB = [1, .60, .26], COLS = [[1, .60, .24], [.36, .74, 1], [1, .44, .62]];
export const needleMat = (k, o = {}) => ({ needles: 1, k, o, userData: { make() { return this; } } });
export const lit = () => { };
/** which shoot goes where, for needles.js to draw */
export function shoots(P, m, bulbs = [], o = {}) { const g = new T.Group(); g.userData.shoots = { P, m, bulbs, o }; return g; }
/** glass: tinted silvering under a clear skin */
export const glass = (col, ro = .04, glit = 0) => mat({ defs: { KEEP: 1 }, surf: `s.alb=vec3(${col});s.me=.96;s.ro=${ro.toFixed(3)};s.coat=.8;s.ao=mix(.45,1.,ss(-.4,.6,dot(normalize(vP.xy-uTc),s.N.xy)*step(.5,uTk)+1.-uTk));${glit ? 's.ro=.16+.2*h13(floor(vO*900.));s.N=normalize(s.N+(h33(floor(vO*700.))-.5)*.5);' : ''}`, head: 'uniform vec2 uTc;uniform float uTk;', uni: GU }); export const GU = { uTc: u(new T.Vector2(.25, .25)), uTk: u(1) };
export const CAPM = 's.alb=vec3(.86,.62,.26);s.me=1.;s.ro=.24;';
export function ball(R) { const g = new Geo(); g.ico([0, 0, 0], R, 4); return g; }
export function ballCap(R) { const g = new Geo(); g.lathe([.30, .305, .295, .26, 0].map(x => x * R), [.88, .92, 1.10, 1.13, 1.135].map(x => x * R), [0, 0, 0], 26, null, (a, i) => i < 3 ? 1 + .035 * Math.sign(sin(a * 13)) : 1); g.tube(linspace(0, TAU, 12).map(a => [.115 * R * cos(a), 0, 1.25 * R + .115 * R * sin(a)]), .020 * R, 4, { cap: false }); return g; }
