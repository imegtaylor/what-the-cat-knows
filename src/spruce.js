// A spruce under snow.  A trunk, boughs all the way up, and on every bough the small fingers that carry the needles: they hang a little, the snow lies along the top of them,
// here thick and there not at all, and between them it is dark.  Height 1, so that one tree can stand in many places at many sizes.
import { Geo, rng, PI, TAU, cos, sin, abs, min, max, hypot, clamp, mix, S3 } from './lib.js';
/** What a finger looks like.  O: where on the tree; k: how rough, in metres.  A = [along the finger, across it, how much snow it carries (below 0: wood and the dark inside; 2 and up: a cushion of snow), how far out it is; 2 more than that: a whole bough, all its fingers side by side; 4 more: the snow alone that lies along the top of a bough].
 *  The snow lies along the top and comes down over the sides, to a ragged line; under it are the needles, and nothing ever lies on what looks down. */
export const SPRUCE = `// how far out the needles reach here, and whether this is the back of one (1) or the dark between two (0)
float cut_=9.,nd_=-1.;
float comb(vec4 A){float s=A.x*7.5-abs(A.y)*2.5+A.z*91.+(A.y>0.?.5:0.),w=fwidth(s);return mix(1.-abs(fract(s)-.5)*2.,.5,ss(.35,.9,w));}
// the fingers of a whole bough, cut out of it
void fans(vec4 A){float e=abs(A.y),c=comb(A),w=fwidth(e);if(A.w<1.5)return;if(A.w>3.5){cut_=-1.;return;}cut_=mix(.34,1.04,ss(.05,.80,c))-ss(.86,1.,A.x)*(1.-c)*.5+w*.5;}
// close to, the edge of a finger is needles, not a line: broad ones as long as the eye cannot tell them apart, then every single one
void needles(vec4 A,float ds){fans(A);float e=abs(A.y),t=A.x,id=A.z*37.,a=t*15.-e*1.9+id,b=t*44.-e*4.2+id+(A.y>0.?0.:.37),d=t*63.-e*5.4+id*2.3+(A.y>0.?0.:.21),far=ss(.22,.60,fwidth(a)),nr=ss(.46,.20,fwidth(b));if(A.w>1.5||A.z<-.5||A.z>1.5)return;
float q=abs(fract(a)-.5)*2.,r=abs(fract(t*23.-e*2.7+id*1.7)-.5)*2.,q2=abs(fract(b)-.5)*2.,r2=abs(fract(d)-.5)*2.,l=.80+.20*fract(floor(b)*.618);cut_=mix(mix(.34+.52*q+.28*r,1.02,far),(.10+.86*ss(.10,.62,q2)+.40*ss(.2,.8,r2)*(1.-q2))*l,nr);nd_=mix(mix(q,.5,far),max(ss(.12,.85,q2),.62*ss(.2,.9,r2)),nr);
if(t>.86&&abs(fract(A.y*2.6+id)-.5)*2.<ss(.84,1.03,t)*(1.-far))cut_=-1.;}
/* The snow is a pillow with an edge of its own: it bridges the gaps between the needles and hangs over them here and there, and the points stick out from under it. */
void spruce(inout S s,vec4 A,vec3 O,float k,out vec3 c,out float snow,out float ao){bool fan=A.w>1.5,pil=A.w>3.5;float cb=fan&&!pil?comb(A):1.,t=A.x,e=abs(A.y),id=fract(A.z)*37.,ex=pil?A.w-4.:fan?A.w-2.:A.w,n=fbm(O*30.+id*.13,3),m=fbm(O*130.+id,2),up=s.G.z,st=nd_<0.?.5+.5*sin((t*21.-e*2.6+id)*6.2832):nd_;
if(A.z>1.5){if(!gl_FrontFacing)discard;snow=1.;ao=mix(.62,1.,ss(-.5,.55,up))*mix(.7,1.,ex);c=vec3(.80,.86,.95)*(.90+.16*m);s.N=bump(s.G,s.P,(n*.8+m*.30)*k*.8,1.);return;}
float b_=mix(-.30,.98,A.z)+(n-.5)*1.25+(m-.5)*.16;if(pil)b_=mix(-.35,1.02,A.z)+(n-.5)*.85+(m-.5)*.07;float E=A.z<-.5?-9.:pil?b_*sqrt(sat(1.-pow((t-.50)/.49,2.))):fan?mix(-.28,1.02,A.z)+(n-.5)*1.15+(m-.5)*.30-ss(.86,1.,t)*.30-(1.-cb)*mix(.22,.62,ss(.004,.020,fwidth(e))):b_>0.?b_*sqrt(sat(1.-pow((t-.40)/.52,2.))):b_,h=E-e;bool off=e>cut_;if(off&&h<0.)discard;
vec3 gr=mix(vec3(.008,.019,.015),vec3(.046,.094,.060),sat(m*.50+st*.52*ss(.04,.35,e)-.02));gr=mix(gr,vec3(.040,.026,.018),ss(.10,.03,e)*(1.-ss(.80,.95,t))*(fan?0.:.8));gr=mix(gr,vec3(.062,.096,.046),ss(.80,1.,t)*.45);gr=mix(gr,vec3(.30,.36,.42),.34*ss(.45,1.,e)*ss(.40,.75,n)*sat(A.z*1.6)*st);
if(A.z<-1.5)gr=mix(vec3(.007,.014,.012)*(.5+n),vec3(.30,.34,.42),ss(.50,.62,fbm(vec3(O.xy*24.,O.z*64.+dot(O.xy,O.xy)*300.),3)+.10*up)*.75);else if(A.z<-.5)gr=vec3(.040,.028,.021)*(.6+m);
snow=ss(-.05,.05,h)*ss(-.22,.02,up);if(off)snow=1.;float pl=sqrt(sat(h*1.5));c=mix(gr,vec3(.78,.845,.95)*(.90+.14*m),snow);ao=mix(.30,1.,ss(.10,.80,ex))*mix(.55,1.,ss(-.5,.40,up))*mix(.78,1.,ss(.0,.5,t))*mix(.42,1.,ss(.0,.7,cb))*mix(1.,.72+.28*pl,snow)*mix(mix(.72,1.,st),1.,snow);if(pil){ao=mix(.52,1.,ss(.05,.75,ex))*(.62+.38*pl);s.N=bump(s.G,s.P,(n*.55+pl*.80+m*.06)*k,1.);}else s.N=bump(s.G,s.P,(n*.35+pl*.62*snow+m*.12*snow+st*.20*(1.-snow))*k,1.);}`;
const nrm = v => { const l = hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** The same tree in four strengths, so that one can take over from the other: 0 far off, 1 on the way there, 2 near by, 3 at arm's length.  Bough for bough it is always the same tree; from far off there are fewer and broader fingers on it.
 *  slim: how wide; load: how much snow lies on it; low: where the boughs begin */
export function spruce(seed, { lod = 2, slim = 1, load = 1, low: Z0 = .050 } = {}) {
  const q0 = rng(400 + seed), g = new Geo(), R = z => (.172 * (1 - z) ** .80 * (1 + .09 * sin(z * 17 + seed)) + .010) * slim, NB = 88, wide = [2.7, 1.8, 1, 1][lod], rows = [2, 3, 3, 4][lod], CO = [[-1, .84, -.58], [0, 0, 1], [1, -.84, -.58]], C5 = [[-1, .92, -.62], [-.55, .60, .45], [0, 0, 1], [.55, -.60, .45], [1, -.92, -.62]];
  // the wood, and the dark inside
  g.tube([[0, 0, -.03], [.0015, .001, .5], [0, 0, .96]], [.0145, .009, .0016], lod > 1 ? 8 : 4, { a: [0, 0, -1, .1] });
  { const n = lod > 1 ? 14 : 7, m = lod > 1 ? 9 : 6; g.grid(m, n, (i, j) => { const z = .045 + .87 * i / (m - 1), a = TAU * j / n, r = R(z) * [.26, .22, .16, .15][lod] * (1 + .25 * sin(a * 3 + i * 2.2)); return [r * cos(a), r * sin(a), z]; }, { wrap: true, a: [0, 0, -2, 0] }); }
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
  /** the whole bough in one piece: a pointed fan that hangs over at the sides.  Behind the single fingers it closes the gaps between them; from far off it is all there is */
  const fan = (at, dir, L, low, snow, wd, dn) => {
    const m = lod ? 5 : 4, k0 = g.k; for (let i = 0; i < m; i++) { const u = i / (m - 1), t = mix(.10, 1.03, u), P = at(t), T = dir(t), H = nrm([-T[1], T[0], 0]), U = nrm(crs(T, H)), w = L * wd * (m === 4 ? [.34, .60, .46, .05] : [.30, .56, .60, .40, .04])[i], hg = mix(.34, .80, low) * (1 - .25 * u); for (const e of [-1, 0, 1]) g.v([P[0] + H[0] * e * w, P[1] + H[1] * e * w, P[2] - dn - abs(e) * hg * w], nrm([U[0] + H[0] * e * hg, U[1] + H[1] * e * hg, U[2]]), [t, e, snow, 2 + clamp(.18 + .82 * t)]); }
    for (let i = 0; i < m - 1; i++) for (let j = 0; j < 2; j++) { const a = k0 + i * 3 + j; g.quad(a + 1, a, a + 3, a + 4); }
  };
  /** the snow along the top of a bough: a long pillow that has slid down a little on both sides */
  const pillow = (at, dir, L, low, snow, wd, th) => {
    const m = lod > 2 ? 9 : 7, C = lod > 2 ? [-1, -.72, -.38, 0, .38, .72, 1] : [-1, -.6, 0, .6, 1], nc = C.length, k0 = g.k; for (let i = 0; i < m; i++) { const u = i / (m - 1), t = mix(.06, 1.0, u), P = at(t), T = dir(t), H = nrm([-T[1], T[0], 0]), U = nrm(crs(T, H)), w = L * wd * (.40 + 1.35 * u - 1.55 * u * u + .06 * sin(u * 9 + snow * 40)), hg = mix(.20, .46, low), up = th * (.55 + .45 * sin(PI * clamp(u * 1.05))); for (const e of C) { const q = 1 - e * e, dz = up * (.35 + .65 * Math.sqrt(q)) - hg * w * abs(e) ** 1.7, s0 = e * (1.05 * up / max(w, 1e-4) * .65 / Math.sqrt(q + .16) + hg * 1.7 * abs(e) ** .7); g.v([P[0] + H[0] * e * w, P[1] + H[1] * e * w, P[2] + dz], nrm([U[0] + H[0] * s0, U[1] + H[1] * s0, U[2]]), [u, e, snow, 4 + clamp(.15 + .85 * t)]); } }
    for (let i = 0; i < m - 1; i++) for (let j = 0; j < nc - 1; j++) { const a = k0 + i * nc + j; g.quad(a + 1, a, a + nc, a + nc + 1); }
  };
  /** a cushion of snow */
  const cushion = (P, a, rx, ry, rz, ex, sl, p1, p2) => { const n = lod > 2 ? 11 : lod > 1 ? 7 : 5, m = lod > 2 ? 5 : lod > 1 ? 3 : 2, k0 = g.k, c = cos(a), s = sin(a), id = 2 + p1 / 7; for (let i = 0; i <= m; i++) { const h = PI / 2 * (1 - i / m) - (i === m ? .35 : 0), r = i ? 1 : 0; for (let j = 0; j < n; j++) { const b = TAU * j / n, w = 1 + .16 * sin(2 * b + p1) + .12 * sin(3 * b + p2), x = cos(h) * cos(b) * w * r, y = cos(h) * sin(b) * w * r, z = sin(h); g.v([P[0] + rx * x * c - ry * y * s, P[1] + rx * x * s + ry * y * c, P[2] + rz * z + sl * rx * x - 5 * rx * rx * x * x], nrm([(x * c / rx - y * s / ry) - sl * c * z / rz, (x * s / rx + y * c / ry) - sl * s * z / rz, z / rz]), [.5, .1, id, ex]); } } for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = k0 + i * n + j, b = k0 + i * n + (j + 1) % n; g.quad(a, b, b + n, a + n); } };
  const carries = (P, ex, r, hung) => clamp(.80 * load + .92 * patch(P) + .44 * (r - .5) - .22 * (1 - ex) - .22 * S3(.86, .97, P[2]) - (hung ? .5 : 0), .002, .985);
  for (let b = 0; b < NB; b++) {
    const q = rng(seed * 977 + b * 31 + 5), f = (b + .5) / NB, z0 = Z0 + (.945 - Z0) * f ** 1.06 + q.u(-.006, .006), an = b * 2.39996 + q.u(-.35, .35), L = R(z0) * q.u(.82, 1.14) * (q() < .08 ? .66 : 1), low = 1 - S3(.10, .80, z0), a0 = mix(.62, -.16, low) + q.u(-.13, .13), sag = mix(.10, .46, low) * q.u(.7, 1.3), tip = mix(.05, .30, low) * q.u(.6, 1.4), c = cos(an), s = sin(an), sway = q.u(-.16, .16), ta = Math.tan(a0);
    const at = t => { const r = L * t * (1 - .05 * low), y = sway * L * t * t; return [c * r - s * y, s * r + c * y, z0 + L * (ta * t - sag * t * t + tip * t ** 3)]; }, dir = t => { const y = 2 * sway * t; return nrm([c - s * y, s + c * y, ta - 2 * sag * t + 3 * tip * t * t]); };
    if (lod > 1) g.tube([at(0), at(.5), at(.94)], [.0030, .0021, .0010], 3, { a: [0, 0, -1, .25], cap: false });
    { const r = rng(seed * 311 + b * 17 + 3), P = at(.6); if (lod > 1) { const sn = clamp(.80 * load + .75 * patch(P) + .40 * (r() - .5) - .30 * S3(.86, .97, P[2]), .01, .97); fan(at, dir, L * .80, low, .05, r.u(.60, .76), .006); if (sn > .22) pillow(at, dir, L, low, sn, r.u(.30, .42), .0062 + .030 * L * r.u(.8, 1.2)); } else fan(at, dir, L * (lod ? 1 : 1.04), low, clamp(.78 * load + .9 * patch(P) + .44 * (r() - .5) - .20 * S3(.86, .97, P[2]) + (lod ? -.16 : .06), .002, .985), r.u(.86, 1.12) * (lod ? .84 : 1), lod ? .006 : 0); }
    const nf = Math.round(3.5 + L * 96), few = lod ? Math.max(1, Math.round(nf / 3.2)) : 0, step = few ? nf / few : 1;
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
