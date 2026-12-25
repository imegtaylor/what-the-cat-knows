// A spruce under snow.  A trunk, boughs all the way up, and on every bough the small fingers that carry the needles: they hang a little, the snow lies along the top of them,
// here thick and there not at all, and between them it is dark.  Height 1, so that one tree can stand in many places at many sizes.
import { Geo, rng, PI, TAU, cos, sin, abs, min, max, hypot, clamp, mix, S3 } from './lib.js';
/** What a finger looks like.  O: where on the tree; k: how rough, in metres.  A = [along the finger, across it, how much snow it carries (below 0: wood and the dark inside; 2 and up: a cushion of snow), how far out it is].
 *  The snow lies along the top and comes down over the sides, to a ragged line; under it are the needles, and nothing ever lies on what looks down. */
export const SPRUCE = `void spruce(inout S s,vec4 A,vec3 O,float k,out vec3 c,out float snow,out float ao){float t=A.x,e=abs(A.y),id=fract(A.z)*37.,ex=A.w,n=fbm(O*30.+id*.13,3),m=fbm(O*130.+id,2),up=s.G.z,st=.5+.5*sin((t*21.-e*2.6+id)*6.2832);
if(A.z>1.5){if(!gl_FrontFacing)discard;snow=1.;ao=mix(.62,1.,ss(-.5,.55,up))*mix(.7,1.,ex);c=vec3(.80,.86,.95)*(.90+.16*m);s.N=bump(s.G,s.P,(n*.8+m*.30)*k*.8,1.);return;}
vec3 gr=mix(vec3(.010,.023,.018),vec3(.044,.090,.058),sat(m*.55+st*.42*ss(.05,.5,e)));gr=mix(gr,vec3(.062,.096,.046),ss(.80,1.,t)*.45);if(A.z<-1.5)gr=mix(vec3(.007,.014,.012)*(.5+n),vec3(.30,.34,.42),ss(.50,.62,fbm(vec3(O.xy*24.,O.z*64.+dot(O.xy,O.xy)*300.),3)+.10*up)*.75);else if(A.z<-.5)gr=vec3(.040,.028,.021)*(.6+m);
float E=mix(-.28,1.02,A.z)+(n-.5)*1.15+(m-.5)*.45-.07*st*ss(.3,.9,e)-ss(.86,1.,t)*.30;snow=A.z<-.5?0.:ss(-.07,.07,E-e)*ss(-.22,.02,up);c=mix(gr,vec3(.78,.845,.95)*(.88+.18*m),snow);ao=mix(.30,1.,ss(.10,.80,ex))*mix(.55,1.,ss(-.5,.40,up))*mix(.78,1.,ss(.0,.5,t));s.N=bump(s.G,s.P,(n*.35+m*.30*snow+st*.22*(1.-snow)+snow*.8)*k,1.);}
// close to, the edge of a finger is needles, not a line
void needles(vec4 A,float ds){if(A.z<-.5||A.z>1.5||ds>11.)return;float e=abs(A.y),t=A.x,id=A.z*37.,far=ss(5.,11.,ds),nr=ss(2.6,1.1,ds),q=abs(fract(t*15.-e*1.9+id)-.5)*2.,r=abs(fract(t*23.-e*2.7+id*1.7)-.5)*2.,c=mix(.34+.52*q+.28*r,1.02,far);
if(nr>0.){float s_=A.y>0.?0.:.37,q2=abs(fract(t*41.-e*3.6+id+s_)-.5)*2.,r2=abs(fract(t*57.-e*4.4+id*2.3+s_)-.5)*2.;c=mix(c,.16+.80*q2+.34*r2*(1.-q2),nr);}
if(e>c||(t>.86&&abs(fract(A.y*2.6+id)-.5)*2.<ss(.84,1.03,t)*(1.-far)))discard;}`;
const nrm = v => { const l = hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** The same tree in four strengths, so that one can take over from the other: 0 far off, 1 on the way there, 2 near by, 3 at arm's length.  Bough for bough it is always the same tree; from far off there are fewer and broader fingers on it.
 *  slim: how wide; load: how much snow lies on it; low: where the boughs begin */
export function spruce(seed, { lod = 2, slim = 1, load = 1, low: Z0 = .050 } = {}) {
  const q0 = rng(400 + seed), g = new Geo(), R = z => (.172 * (1 - z) ** .80 * (1 + .09 * sin(z * 17 + seed)) + .010) * slim, NB = 88, wide = [2.7, 1.8, 1, 1][lod], rows = [2, 3, 3, 4][lod], CO = [[-1, .84, -.58], [0, 0, 1], [1, -.84, -.58]], C5 = [[-1, .92, -.62], [-.55, .60, .45], [0, 0, 1], [.55, -.60, .45], [1, -.92, -.62]];
  // the wood, and the dark inside
  g.tube([[0, 0, -.03], [.0015, .001, .5], [0, 0, .96]], [.0145, .009, .0016], lod > 1 ? 8 : 4, { a: [0, 0, -1, .1] });
  { const n = lod > 1 ? 14 : 7, m = lod > 1 ? 9 : 6; g.grid(m, n, (i, j) => { const z = .045 + .87 * i / (m - 1), a = TAU * j / n, r = R(z) * [.40, .27, .16, .15][lod] * (1 + .25 * sin(a * 3 + i * 2.2)); return [r * cos(a), r * sin(a), z]; }, { wrap: true, a: [0, 0, -2, 0] }); }
  // where on the tree the snow has stayed: patches, not every bough alike
  const pw = [...Array(9)].map(() => [q0.u(-1, 1) * 32, q0.u(-1, 1) * 32, q0.u(9, 30), q0() * TAU]), patch = p => { let v = 0; for (const [a, b, c, d] of pw) v += sin(p[0] * a + p[1] * b + p[2] * c + d); return v / 9; };
  /** one finger: from P along D, so long, so wide, so much snow on it */
  const finger = (P, D, L, w, ex, droop, id) => {
    D = nrm(D); let S = crs(D, [0, 0, 1]); S = hypot(...S) < .2 ? nrm(crs(D, [cos(ex * 40), sin(ex * 40), 0])) : nrm(S); const k0 = g.k, m = rows, top = .42 + .95 * id, cs = lod > 2 ? C5 : CO; w *= .92 + .30 * id;
    for (let i = 0; i < m; i++) {
      const u = i / (m - 1), W = w * (m === 2 ? (i ? .40 : 1) : m === 3 ? [.62, 1, .30][i] : [.60, .98, .84, .26][i]), d = [D[0], D[1], D[2] - 2 * droop * u], U = nrm(crs(S, d)), c = [P[0] + D[0] * L * u, P[1] + D[1] * L * u, P[2] + D[2] * L * u - droop * L * u * u];
      if (lod) for (const [e, o, h0] of cs) { const h = h0 > 0 ? h0 * top : h0, n = e ? nrm([U[0] * (1.05 - .43 * abs(e)) + S[0] * e * .78, U[1] * (1.05 - .43 * abs(e)) + S[1] * e * .78, U[2] * (1.05 - .43 * abs(e)) + S[2] * e * .78]) : U; g.v([c[0] + S[0] * e * W + U[0] * h * W, c[1] + S[1] * e * W + U[1] * h * W, c[2] + S[2] * e * W + U[2] * h * W], n, [u, e, id, ex]); }
      else for (const e of [-1, 1]) g.v([c[0] + S[0] * e * W, c[1] + S[1] * e * W, c[2] + S[2] * e * W - .35 * W * (e > 0 ? 1 : 0)], nrm([U[0] + S[0] * e * .5, U[1] + S[1] * e * .5, U[2] + S[2] * e * .5]), [u, e * .8, id, ex]);
    }
    const n = lod ? cs.length : 2; for (let i = 0; i < m - 1; i++) for (let j = 0; j < n - 1; j++) { const a = k0 + i * n + j; g.quad(a, a + 1, a + 1 + n, a + n); }
  };
  /** a cushion of snow */
  const cushion = (P, a, rx, ry, rz, ex, sl, p1, p2) => { const n = lod > 2 ? 11 : lod > 1 ? 7 : 5, m = lod > 2 ? 5 : lod > 1 ? 3 : 2, k0 = g.k, c = cos(a), s = sin(a), id = 2 + p1 / 7; for (let i = 0; i <= m; i++) { const h = PI / 2 * (1 - i / m) - (i === m ? .35 : 0), r = i ? 1 : 0; for (let j = 0; j < n; j++) { const b = TAU * j / n, w = 1 + .16 * sin(2 * b + p1) + .12 * sin(3 * b + p2), x = cos(h) * cos(b) * w * r, y = cos(h) * sin(b) * w * r, z = sin(h); g.v([P[0] + rx * x * c - ry * y * s, P[1] + rx * x * s + ry * y * c, P[2] + rz * z + sl * rx * x - 5 * rx * rx * x * x], nrm([(x * c / rx - y * s / ry) - sl * c * z / rz, (x * s / rx + y * c / ry) - sl * s * z / rz, z / rz]), [.5, .1, id, ex]); } } for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = k0 + i * n + j, b = k0 + i * n + (j + 1) % n; g.quad(a, b, b + n, a + n); } };
  const carries = (P, ex, r, hung) => clamp(.70 * load + 1.0 * patch(P) + .44 * (r - .5) - .22 * (1 - ex) - .22 * S3(.86, .97, P[2]) - (hung ? .5 : 0), .002, .985);
  for (let b = 0; b < NB; b++) {
    const q = rng(seed * 977 + b * 31 + 5), f = (b + .5) / NB, z0 = Z0 + (.945 - Z0) * f ** 1.06 + q.u(-.006, .006), an = b * 2.39996 + q.u(-.35, .35), L = R(z0) * q.u(.82, 1.14) * (q() < .08 ? .66 : 1), low = 1 - S3(.10, .80, z0), a0 = mix(.62, -.16, low) + q.u(-.13, .13), sag = mix(.10, .46, low) * q.u(.7, 1.3), tip = mix(.05, .30, low) * q.u(.6, 1.4), c = cos(an), s = sin(an), sway = q.u(-.16, .16), ta = Math.tan(a0);
    const at = t => { const r = L * t * (1 - .05 * low), y = sway * L * t * t; return [c * r - s * y, s * r + c * y, z0 + L * (ta * t - sag * t * t + tip * t ** 3)]; }, dir = t => { const y = 2 * sway * t; return nrm([c - s * y, s + c * y, ta - 2 * sag * t + 3 * tip * t * t]); };
    if (lod > 1) g.tube([at(0), at(.5), at(.94)], [.0030, .0021, .0010], 3, { a: [0, 0, -1, .25], cap: false });
    const nf = Math.round(3.5 + L * 96), few = lod ? Math.max(1, Math.round(nf / 3.2)) : 3, step = nf / few;
    const pick = lod > 1 ? null : new Set(Array.from({ length: few }, (_, i) => min(nf - 1, Math.floor((i + .5) * step))));
    for (let i = 0; i <= nf; i++) {
      const last = i === nf, r1 = q(), r2 = q.u(.82, 1.18), r3 = q(), r4 = q.u(.5, 1.5), r5 = q.u(.80, 1.22), r6 = q.u(.86, 1.20), r7 = q(), r8 = q(), r9 = q.u(.55, .85); if (pick && !last && !pick.has(i)) continue;
      const t = last ? .90 : .13 + .84 * (i + .7 * r1) / nf, P = at(t), T = dir(t), H = nrm([-T[1], T[0], 0]), sd = (pick ? Math.floor(i / step) : i) % 2 ? 1 : -1, th = last ? 0 : mix(1.12, .50, t) * r2, ex = clamp((hypot(P[0], P[1]) / (R(P[2]) * 1.02)) * .92 + .08 * r3), hang = mix(.10, .46, low) * r4, D = [T[0] * cos(th) + H[0] * sd * sin(th), T[1] * cos(th) + H[1] * sd * sin(th), T[2] * cos(th) - hang * sin(th) * .8 + (last ? .10 : 0)], len = (last ? .030 + .10 * L : (L * (.20 + .36 * (1 - t)) + .013) * r5) * (lod ? 1 : 1.12);
      finger(P, D, len, .0062 * wide * r6 * (last ? 1.1 : 1), ex, .16 + .22 * low * r7, carries(P, ex, r8, 0));
      // and what hangs below it, where no snow gets to
      if (lod > 1 && i % 3 === 1 && low > .25) finger([P[0], P[1], P[2] - .002], [T[0] * .30 + H[0] * sd * .25, T[1] * .30 + H[1] * sd * .25, -1], len * r9, .0057 * r6, ex * .72, 0, carries(P, ex, r8, 1));
    }
    const r1 = q(), t = q.u(.55, .92), k0 = q.u(.7, 1.25), tw = q.u(-.2, .2), p1 = q() * 6, p2 = q() * 6; if (lod && low > .12 && r1 < .80 * load * S3(.02, .10, L)) { const P = at(t), T = dir(t), k = k0 * mix(.7, 1.1, low), h = hypot(T[0], T[1]) || 1; cushion([P[0], P[1], P[2] + .001], Math.atan2(T[1], T[0]) + tw, .030 * k, .0142 * k, .0100 * k, 1, T[2] / h, p1, p2); }
  }
  // the leader, and the ring of small ones round it
  finger([0, 0, .935], [.02, .01, 1], .068, .0059 * min(wide, 1.6), 1, 0, .25); for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + seed; finger([0, 0, .945 + .006 * i], [cos(a) * .75, sin(a) * .75, .8], .026, .0050 * min(wide, 1.6), 1, .05, .45); }
  return g;
}
