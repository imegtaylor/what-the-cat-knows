// Fir green: thousands of shoots, each a handful of slivers, lit by what was worked out for it and by the nearest little bulb.
import * as T from 'three';
import { Geo, rng, PI, TAU, cos, sin, min, max, clamp, add, norm, cross, dot, linspace, atOnce } from './lib.js';
import { G, u, COMMON, LIGHT } from './gfx.js';
function twig(seed, nn, fat) { const r = rng(seed), g = new Geo(), L = .125, bend = r.u(-.10, .18), ax = x => [x, 0, bend * x * x / L * 1.2]; for (let i = 0; i < nn; i++) { const x = L * ((i + .5) / nn) ** .94; let a = (i % 2 ? 1 : -1) * r.n(1.05, .42); if (r() < .16) a = r.u(-3.1, 3.1); const ln = .0215 * (1 - .45 * (x / L) ** 5) * (.35 + .65 * min(1, x / L * 7)) * r.u(.8, 1.12), f = r.n(.92, .14), d = norm([cos(f), sin(f) * sin(a), sin(f) * cos(a) * .72 + .10]), up = norm(add([0, 0, 1], d, -d[2])), s = cross(d, up), w = .00105 * fat * r.u(.85, 1.2), p0 = ax(x), tone = .25 + .2 * x / L + r.u(-.08, .08), A = g.v(add(p0, s, -w), norm(add(up, s, -.5)), [tone, 0, 0, 0]), B = g.v(add(p0, s, w), norm(add(up, s, .5)), [tone + .1, .2, 0, 0]), D = g.v(add(add(p0, d, ln), up, -ln * .06), up, [tone + .55, 1, 0, 0]); g.i.push(A, B, D); } g.tube(linspace(-.012, L * 1.01, 3).map(ax), [.0017, .0007], 3, { a: [0, 0, 1, 0], cap: false }); return g.geo(); }
/** the same shoot for the lens to come close to: blunt flat needles, dark and glossy above, each with a rounded back */
function spray(seed, nn = 150) { const r = rng(seed), g = new Geo(), L = .125, bend = r.u(-.10, .18), ax = x => [x, 0, bend * x * x / L * 1.2]; for (let i = 0; i < nn; i++) { const x = L * ((i + .5) / nn) ** .94; let a = (i % 2 ? 1 : -1) * r.n(1.05, .42); if (r() < .16) a = r.u(-3.1, 3.1); const ln = .0205 * (1 - .45 * (x / L) ** 5) * (.35 + .65 * min(1, x / L * 7)) * r.u(.82, 1.14), f = r.n(.92, .14), d = norm([cos(f), sin(f) * sin(a), sin(f) * cos(a) * .72 + .10]), up = norm(add([0, 0, 1], d, -d[2])), s = cross(d, up), w = .00056 * r.u(.85, 1.2), p0 = ax(x), tone = .22 + .2 * x / L + r.u(-.09, .09), cu = r.u(-.10, .16), row = [[0, .60], [.25, 1], [.90, .95], [1, .55]].map(([q, k]) => { const m = add(add(p0, d, ln * q), up, ln * cu * q * q); return [-1, 1].map(e => g.v(add(m, s, e * w * k), norm(add(up, s, e * .95)), [tone + .16 * q, 0, 0, 0])); }); for (let j = 0; j < 3; j++) g.quad(row[j][0], row[j][1], row[j + 1][1], row[j + 1][0]); } g.tube(linspace(-.012, L * 1.01, 7).map(ax), [.0015, .0008], 5, { a: [0, 0, 1, 0], cap: false }); return g.geo(); }
const F_ = new T.Frustum();
export const FIR = { nn: 46, fat: 1.75, kinds: 4 };
/** list: {P:[[pos,dir,size,roll]...], M: matrix, bulbs:[[x,y,z,strength,colour]...]} ; lit: bytes per shoot, or null */
export const needles = (...a) => atOnce(needlesBySteps(...a));
export function* needlesBySteps(lists, lit, { glow = u(1), cast = u(.0011), wake = 'float wake(vec3 p){return 1.;}', uni = {}, cols = [[1, .60, .26], [.36, .74, 1], [1, .44, .62]], grow = 1.16, order = 1, scale = 1, tone = [1, 1, 1], fill = 0, out = null, cut: CUT = 0 } = {}) {
  const r = rng(77), all = []; let id = 0; for (const { P, M, bulbs } of lists) { const cell = .16 * scale, H = new Map(), key = (a, b, c) => ((a + 1024) * 2048 + b + 1024) * 2048 + c + 1024, W = bulbs.map(b => { const v = new T.Vector3(b[0], b[1], b[2]); M && v.applyMatrix4(M); return [v.x, v.y, v.z, b[3], b[4] || 0]; }); W.forEach((b, i) => { const k = key(...[0, 1, 2].map(c => Math.floor(b[c] / cell))); (H.get(k) || H.set(k, []).get(k)).push(i); });
    for (const [p, d, s, roll = 0] of P) { if (id % 400 === 399) yield; const v = new T.Vector3(...p), e = new T.Vector3(...d); let k = s * grow; if (M) { v.applyMatrix4(M); e.transformDirection(M); k *= M.getMaxScaleOnAxis(); } const c = [v.x + e.x * .06 * k, v.y + e.y * .06 * k, v.z + e.z * .06 * k], ci = c.map(x => Math.floor(x / cell)); let best = 1e9, bi = -1; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let q = -1; q <= 1; q++) for (const j of H.get(key(ci[0] + a, ci[1] + b, ci[2] + q)) || []) { const w = W[j], D = (w[0] - c[0]) ** 2 + (w[1] - c[1]) ** 2 + (w[2] - c[2]) ** 2; if (D < best) { best = D; bi = j; } } all.push({ v, e, k, roll, b: bi < 0 ? null : W[bi], id: id++, c }); } }
  // a shoot that would grow into something solid is a smaller shoot, or none
  if (out) for (let i = all.length - 1; i >= 0; i--) { const s = all[i], hit = k => [0, .3, .55, .8, 1.05].some(q => out(s.v.x + s.e.x * .125 * k * q, s.v.y + s.e.y * .125 * k * q, s.v.z + s.e.z * .125 * k * q, q > .1 && q < 1 ? .013 * k : .002)); if (hit(s.k)) { s.k *= .55; if (hit(s.k)) all.splice(i, 1); } }
  for (let i = all.length - 1; i > 0; i--) { const j = r.i(i + 1); [all[i], all[j]] = [all[j], all[i]]; } yield; const grp = new T.Group(), K = FIR.kinds;
  const mat = new T.ShaderMaterial({ glslVersion: T.GLSL3, side: T.DoubleSide, uniforms: { ...G, uGlow: glow, uCast: cast, uBC: u(cols.map(c => new T.Vector3(...c))), uFat: u(1), uScl: u(scale), uNe: u(0), uTone: u(new T.Vector3(...tone)), ...uni }, defines: lit ? { BAKE: 1 } : {},
    vertexShader: `in vec4 aux,iA,iX,iY,iB;\n#ifdef BAKE\nin vec4 iL,iT;\n#endif\nout vec3 vC;
#ifdef CLOSE
out float vK;
#endif
uniform float uGlow,uCast,uFat,uScl;uniform vec3 uBC[3],uTone;${COMMON}${LIGHT}${wake}
uniform float uNe;
void main(){
#ifndef CLOSE
if(uNe>0.&&distance(uEye,iA.xyz+iX.xyz*.05*iA.w)<uNe*.84){gl_Position=vec4(2.,2.,2.,1.);return;}
#endif
vec3 X=iX.xyz,Y=iY.xyz,Z=cross(X,Y),p=position*vec3(1.,uFat,uFat)*iA.w,P=iA.xyz+X*p.x+Y*p.y+Z*p.z,N=normalize(X*normal.x+Y*normal.y+Z*normal.z),V=normalize(uEye-P);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);if(dot(N,V)<0.)N=-N;
float to=aux.x,rn=iX.w;vec3 a=to<.6?mix(vec3(.012,.034,.016),vec3(.024,.062,.026),to/.6):mix(vec3(.024,.062,.026),vec3(.060,.115,.038),(to-.6)/.4);a*=(.8+.65*rn)*uTone;if(aux.z>.5)a=vec3(.075,.045,.028);
#ifdef BAKE
vec4 l=iL*iL;vec3 e=(l.x*uG[0]+l.y*uG[1]+l.z*uG[2]*uGlow+l.w*uG[3])*iT.rgb*2.+uSH[0]*.12;vec3 E=e*(.72+.5*N.z*.5+.28*dot(N,X));
#else
vec3 e=sh(X)*iY.w,E=sh(N)*iY.w;
#endif
for(int i=0;i<3;i++){vec3 L=uKL[i].xyz-P;float d2=dot(L,L)+uKL[i].w*uKL[i].w;E+=uKC[i]/d2*sat(dot(N,normalize(L))*.7+.3)*${lit ? '.0' : '.8'};}
vec3 b=iB.xyz-P;float d2=dot(b,b),on=wake(iB.xyz)*uGlow*uCast*fract(iB.w)*2.*uScl*uScl/(d2+.00016*uScl*uScl);vec3 bc=uBC[int(iB.w)]*on;float nl=dot(N,normalize(b));E+=bc*max(nl*.6+.4,0.);
vC=a*E*1.15+a*vec3(1.5,1.8,1.)*.42*bc*max(-nl*.6+.4,0.)+(e*.5+bc*.25)*(.016+.09*pow(1.-abs(dot(N,V)),4.))*(1.+aux.y);vC=min(fogged(vC,P),vec3(12.));
#ifdef CLOSE
vK=ss(uNe,uNe*.86,distance(uEye,iA.xyz+iX.xyz*.05*iA.w));
#endif
}`,
    fragmentShader: `precision highp float;in vec3 vC;layout(location=0) out vec4 o0;
#ifdef CLOSE
in float vK;uniform vec4 uSs;
#endif
void main(){
#ifdef CLOSE
if(vK<.995&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uSs.y)>vK)discard;
#endif
o0=vec4(vC,1.);}` });
  // smaller shoots further in, between the ones that show, each lit like the one it stands behind
  const more = []; if (fill) { const f = rng(93), w = () => f() * 2 - 1; for (const s of all) { if (more.length % 400 === 399) yield; if (f() > fill) continue; const d = .035 + .075 * f(), e = new T.Vector3(s.e.x * .8 + w() * .62, s.e.y * .8 + w() * .62, s.e.z * .8 + w() * .50 + .05).normalize(); const o_ = { v: s.v.clone().addScaledVector(s.e, -d * s.k).add(new T.Vector3(w() * .014, w() * .014, w() * .014)), e, k: s.k * (.66 + .34 * f()), roll: f() * 6.28, id: s.id, b: s.b }; if (out && [0, .5, 1].some(q => out(o_.v.x + e.x * .125 * o_.k * q, o_.v.y + e.y * .125 * o_.k * q, o_.v.z + e.z * .125 * o_.k * q, .006))) continue; more.push(o_); } }
  const part = [all, more].map(L_ => { const m = new Map(); for (const s of L_) { const k = CUT ? [s.v.x, s.v.y, s.v.z].map((x, i) => Math.floor(x / (CUT * (i > 1 ? .75 : 1)) + .35)).join() : ''; (m.get(k) || m.set(k, []).get(k)).push(s); } return [...m.values()]; }), jobs = []; for (let q = 0; q < (fill ? 2 * K : K); q++) for (const L_ of part[q >= K ? 1 : 0]) { const l = L_.filter((_, i) => i % K === q % K); if (l.length) jobs.push([q, l]); }
  const twigs = []; for (const [q, l] of jobs) { yield; const ex = q >= K, n = l.length, g = new T.InstancedBufferGeometry(), t = twigs[q] ||= ex ? twig(60 + q, 30, FIR.fat * 1.55) : twig(40 + q, FIR.nn, FIR.fat), A = new Float32Array(4 * n), X = new Float32Array(4 * n), Y = new Float32Array(4 * n), B = new Float32Array(4 * n), L = lit && new Uint8Array(4 * n), Ti = lit && new Uint8Array(4 * n); g.index = t.index; for (const k in t.attributes) g.setAttribute(k, t.attributes[k]);
    l.forEach((s, i) => { const x = [s.e.x, s.e.y, s.e.z]; let y = norm(cross(Math.abs(x[2]) < .98 ? [0, 0, 1] : [0, 1, 0], x)); const z = cross(x, y), c = cos(s.roll), d = sin(s.roll); y = [0, 1, 2].map(k => y[k] * c + z[k] * d); A.set([s.v.x, s.v.y, s.v.z, s.k], 4 * i); X.set([...x, r()], 4 * i); Y.set([...y, 1], 4 * i); s.b ? B.set([s.b[0], s.b[1], s.b[2], s.b[4] + clamp(s.b[3] * .5, .01, .98)], 4 * i) : B.set([s.v.x, s.v.y, s.v.z + 5, .01], 4 * i); if (lit) { for (let k = 0; k < 4; k++) { L[4 * i + k] = lit[0].array[4 * s.id + k] * (ex ? .80 : 1); Ti[4 * i + k] = lit[1].array[4 * s.id + k]; } } });
    const at = (k, a, s = 4, nr = false) => g.setAttribute(k, new T.InstancedBufferAttribute(a, s, nr)); at('iA', A); at('iX', X); at('iY', Y); at('iB', B); if (lit) { at('iL', L, 4, true); at('iT', Ti, 4, true); } g.instanceCount = n; const m = new T.Mesh(g, mat); m.frustumCulled = false; m.userData.n = n; m.userData.extra = ex; if (ex) m.userData.noShadow = 1; else { const d = m.userData.dim = new T.InstancedBufferGeometry(), w = twigs[100 + q] ||= twig(40 + q, 20, FIR.fat * 2.1); d.index = w.index; d.setAttribute('position', w.attributes.position); for (const k of ['iA', 'iX', 'iY']) d.setAttribute(k, g.attributes[k]); d.userData.most = Math.ceil(n * .8); } m.renderOrder = order; grp.add(m); }
  // the shoots nearest the lens, gathered again whenever it has moved a little
  if (lit) { const N = 260, m2 = new T.ShaderMaterial({ glslVersion: T.GLSL3, side: T.DoubleSide, uniforms: mat.uniforms, defines: { ...mat.defines, CLOSE: 1 }, vertexShader: mat.vertexShader, fragmentShader: mat.fragmentShader }); const t = spray(71), g = new T.InstancedBufferGeometry(); g.index = t.index; for (const k in t.attributes) g.setAttribute(k, t.attributes[k]); const K_ = ['iA', 'iX', 'iY', 'iB', 'iL', 'iT']; for (const k of K_) { const by = k === 'iL' || k === 'iT', a = new T.InstancedBufferAttribute(by ? new Uint8Array(4 * N) : new Float32Array(4 * N), 4, by); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); } g.instanceCount = 0; const m = new T.Mesh(g, m2), kids = grp.children.slice(), at_ = new T.Vector3(1e9, 0, 0); m.frustumCulled = false; m.renderOrder = order; m.userData.close = m.userData.extra = true; m.userData.noShadow = 1; m.userData.n = N; grp.add(m); let ver = -1;
    grp.userData.near = (eye, R = .60 * scale) => { const v = kids[0].geometry.attributes.iA.version; if (ver === v && at_.distanceToSquared(eye) < (.03 * scale) ** 2 && mat.uniforms.uNe.value === R) return; ver = v; at_.copy(eye); let n = 0; const lim = (R + .09 * scale) ** 2; for (const q of kids) { const A = q.geometry.attributes, a = A.iA.array, x = A.iX.array, c = q.geometry.instanceCount; for (let i = 0; i < c && n < N; i++) { const o = 4 * i, k = .05 * a[o + 3], dx = a[o] + x[o] * k - eye.x, dy = a[o + 1] + x[o + 1] * k - eye.y, dz = a[o + 2] + x[o + 2] * k - eye.z; if (dx * dx + dy * dy + dz * dz > lim) continue; for (const j of K_) { const f = A[j].array, w = g.attributes[j].array; for (let e = 0; e < 4; e++) w[4 * n + e] = f[o + e]; } n++; } } g.instanceCount = n; m.visible = n > 0; for (const j of K_) g.attributes[j].needsUpdate = true; mat.uniforms.uNe.value = n < N ? R : 0; if (n >= N) { g.instanceCount = 0; if (R > .25 * scale) { grp.userData.near(eye, R * .8); } } }; }
  /** what is not on the picture is left out: each piece knows where its shoots are, also after the tree has gone over */
  if (CUT) grp.userData.sight = vp => { const f = F_.setFromProjectionMatrix(vp); for (const m of grp.children) { if (m.userData.close) continue; const a = m.geometry.attributes.iA; if (m.userData.ver !== a.version) { m.userData.ver = a.version; const b = m.userData.ball ||= new T.Sphere(), A = a.array; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (let i = 0; i < A.length; i += 4) { if (A[i + 3] < 1e-4) continue; x0 = min(x0, A[i]); x1 = max(x1, A[i]); y0 = min(y0, A[i + 1]); y1 = max(y1, A[i + 1]); z0 = min(z0, A[i + 2]); z1 = max(z1, A[i + 2]); } b.center.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); b.radius = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + .16; } m.visible = f.intersectsSphere(m.userData.ball); } };
  /** a tired phone gets fewer, fatter needles */
  grp.userData.dense = k => { mat.uniforms.uFat.value = 1 + (1 - k) * .8; grp.children.forEach(m => { if (!m.userData.close) m.geometry.instanceCount = Math.floor(m.userData.n * k); }); }; grp.userData.mat = mat; return grp;
}
