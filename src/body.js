// The whole cat, standing: his shape and his bones.  x forward, y to his left, z up, metres.  His coat is grown beforehand (bake/cat).
import { abs, min, hypot, clamp, mix, norm } from './lib.js';
const smin = (a, b, k) => { const h = clamp(.5 + .5 * (b - a) / k); return b * (1 - h) + a * h - k * h * (1 - h); };
const el = (x, y, z, c, r) => { x -= c[0]; y -= c[1]; z -= c[2]; const k = Math.sqrt((x / r[0]) ** 2 + (y / r[1]) ** 2 + (z / r[2]) ** 2) + 1e-9, g = Math.sqrt((x / r[0] ** 2) ** 2 + (y / r[1] ** 2) ** 2 + (z / r[2] ** 2) ** 2) + 1e-9; return k * (k - 1) / g; };
const cap = (x, y, z, a, b, ra, rb) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz)); return hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - (ra + (rb - ra) * t); };
/** middle of the skull */
export const HC = [.200, 0, .314];
/** joints as she stands; the left side only, the right is its mirror */
export const FR = { sh: [.098, .034, .205], el: [.068, .040, .132], wr: [.092, .036, .040], ball: [.106, .036, .012] }, HI = { hip: [-.132, .034, .215], kn: [-.082, .046, .140], hk: [-.158, .038, .066], ball: [-.122, .038, .012] };
export const TAILN = 10, TAIL = Array.from({ length: TAILN + 1 }, (_, i) => [-.190 - .0295 * i, 0, .242 - .0022 * i]);
/** name, parent, where it turns */
export const BONES = [['pelvis', -1, [-.140, 0, .222]], ['sp1', 0, [-.078, 0, .234]], ['sp2', 1, [-.012, 0, .238]], ['chest', 2, [.052, 0, .236]], ['neck', 3, [.114, 0, .250]], ['head', 4, [.150, 0, .282]],
  ...TAIL.slice(0, TAILN).map((p, i) => ['t' + i, i ? 5 + i : 0, p]),
  ...[1, -1].flatMap((s, k) => { const n = k ? 'R' : 'L', m = p => [p[0], p[1] * s, p[2]], b = 6 + TAILN + 7 * k; return [['fu' + n, 3, m(FR.sh)], ['fl' + n, b, m(FR.el)], ['fp' + n, b + 1, m(FR.wr)], ['hu' + n, 0, m(HI.hip)], ['hl' + n, b + 3, m(HI.kn)], ['hm' + n, b + 4, m(HI.hk)], ['hp' + n, b + 5, m(HI.ball)]]; }),
  // the skin of his flanks and shoulders lies loose over the top of each leg: it goes with it, but only part of the way
  ...[1, -1].flatMap((s, k) => { const n = k ? 'R' : 'L', m = p => [p[0], p[1] * s, p[2]], b = 6 + TAILN + 14 + 4 * k; return [['xu' + n, 0, m(HI.hip)], ['xl' + n, b, m(HI.kn)], ['yu' + n, 3, m(FR.sh)], ['yl' + n, b + 2, m(FR.el)]]; })];
export const NB = BONES.length, BI = Object.fromEntries(BONES.map((b, i) => [b[0], i]));
const toe = (x, y, z, o, rx) => { let d = 1; for (const [tx, ty, r] of [[.0196, -.0186, .0122], [.0286, -.0063, .0134], [.0286, .0063, .0134], [.0196, .0186, .0122]]) d = min(d, el(x, y, z, [o[0] + tx, o[1] + ty, .0112], [r, .0071, .0108])); return d; };
export const HS = 1.36;
/** distance to her skin */
export function bodyD(p) {
  const x = p[0], y = abs(p[1]), z = p[2]; let d = el(x, y, z, [.044, 0, .200], [.130, .095, .098]); d = smin(d, el(x, y, z, [-.055, 0, .196], [.120, .095, .092]), .03); d = smin(d, el(x, y, z, [-.138, 0, .204], [.084, .088, .084]), .03);
  d = smin(d, el(x, y, z, [.092, .040, .194], [.046, .031, .060]), .022); d = smin(d, el(x, y, z, [-.122, .042, .181], [.063, .036, .067]), .020); d = smin(d, el(x, y, z, [-.121, .051, .146], [.056, .038, .066]), .024); d = smin(d, cap(x, y, z, [.080, 0, .222], [.154, 0, .278], .088, .052), .030); d = smin(d, el(x, y, z, [.124, 0, .206], [.052, .050, .062]), .025); d = smin(d, el(x, y, z, [.150, 0, .244], [.044, .056, .042]), .026);
  if (z < .22) { let l = cap(x, y, z, FR.sh, FR.el, .029, .0250); l = smin(l, cap(x, y, z, FR.el, FR.wr, .0245, .0205), .010); l = smin(l, cap(x, y, z, FR.wr, [FR.ball[0] + .004, FR.ball[1], .0190], .0205, .0200), .008); if (z < .05) { l = smin(l, el(x, y, z, [FR.ball[0] + .002, FR.ball[1], .0166], [.0232, .0236, .0166]), .006); l = smin(l, toe(x, y, z, [FR.ball[0] + .002, FR.ball[1]], 1), .0030); } d = smin(d, l, .014);
    let h = cap(x, y, z, [-.120, .038, .185], HI.kn, .040, .0265); h = smin(h, cap(x, y, z, HI.kn, HI.hk, .0265, .0185), .012); h = smin(h, cap(x, y, z, HI.hk, [HI.ball[0] + .002, HI.ball[1], .0180], .0182, .0188), .007); if (z < .05) { h = smin(h, el(x, y, z, [HI.ball[0] + .002, HI.ball[1], .0160], [.0230, .0224, .0160]), .006); h = smin(h, toe(x, y, z, [HI.ball[0] + .002, HI.ball[1]], 1), .0030); } d = smin(d, h, .014); }
  return smin(d, cap(x, y, z, [-.170, 0, .240], TAIL[TAILN], .0205, .0110), .018);
}
export const gradOf = f => (p, e = 6e-4) => norm([0, 1, 2].map(i => { const a = p.slice(), b = p.slice(); a[i] += e; b[i] -= e; return f(a) - f(b); }));
// what each bone holds on to, for the first guess at who moves which bit of skin
const SEG = BONES.map(([n], i) => { if (/^[xy]/.test(n)) return [[9, 9, 9], [9, 9, 9.1], .001]; const j = q => BONES[BI[q]][2], S = n.slice(-1), m = p => S === 'R' ? [p[0], -p[1], p[2]] : p; switch (n.length > 2 && /^[fh][ulpm][LR]$/.test(n) ? n.slice(0, 2) : n) { case 'pelvis': return [[-.165, 0, .215], j('sp1'), .052]; case 'sp1': return [j('sp1'), j('sp2'), .050]; case 'sp2': return [j('sp2'), j('chest'), .055]; case 'chest': return [j('chest'), [.115, 0, .222], .058]; case 'neck': return [[.120, 0, .254], [.147, 0, .280], .046]; case 'head': return [[.157, 0, .294], HC, .038]; case 'fu': return [m(FR.sh), m(FR.el), .024]; case 'fl': return [m(FR.el), m(FR.wr), .014]; case 'fp': return [m(FR.wr), m([FR.ball[0] + .02, FR.ball[1], .010]), .013]; case 'hu': return [m([-.128, .036, .195]), m(HI.kn), .030]; case 'hl': return [m(HI.kn), m(HI.hk), .016]; case 'hm': return [m(HI.hk), m(HI.ball), .012]; case 'hp': return [m(HI.ball), m([HI.ball[0] + .026, HI.ball[1], .009]), .012]; } const k = +n.slice(1); return [TAIL[k], TAIL[k + 1], .013]; });
/** weights: nearest bone first, then spread along the skin */
export function weigh(V, F, rounds = 24) {
  const n = V.length, W = new Float32Array(n * NB); V.forEach((p, i) => { let b = 1e9, k = 0; SEG.forEach(([a, c, r], j) => { const nm = BONES[j][0].slice(-1); if ((nm === 'L' && p[1] < -.002) || (nm === 'R' && p[1] > .002)) return; const d = cap(p[0], p[1], p[2], a, c, r, r); if (d < b) { b = d; k = j; } }); W[i * NB + k] = 1; });
  const A = Array.from({ length: n }, () => new Set()); for (const f of F) for (let q = 0; q < 3; q++) { A[f[q]].add(f[(q + 1) % 3]); A[f[q]].add(f[(q + 2) % 3]); } const N = A.map(s => [...s]); let U = W; for (let r = 0; r < rounds; r++) { const Q = new Float32Array(n * NB); for (let i = 0; i < n; i++) { const l = N[i], k = .62 / l.length; for (let b = 0; b < NB; b++) { let s = 0; for (const j of l) s += U[j * NB + b]; Q[i * NB + b] = U[i * NB + b] * .38 + s * k; } } U = Q; }
  // what is trunk and not leg
  const s3 = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }; V.forEach((p, i) => { const h = s3(.097, .113, p[2]) * s3(-.152, -.126, p[0]), f = s3(.104, .120, p[2]) * s3(-.03, .0, p[0]); for (const n of ['L', 'R']) for (const [a, b, k] of [['hu', 'xu', h], ['hl', 'xl', h], ['fu', 'yu', f], ['fl', 'yl', f]]) { const q = i * NB + BI[a + n], w = U[q]; U[i * NB + BI[b + n]] = w * k; U[q] = w * (1 - k); } });
  // between front and hind legs there is only belly: no leg pulls it along
  V.forEach((p, i) => { const k = s3(-.088, -.060, p[0]) * s3(.052, .026, p[0]) * s3(.096, .105, p[2]) * mix(1, .55, s3(.050, .080, abs(p[1])) * s3(.12, .15, p[2])); if (k < .001) return; let t = 0; for (let b = 6 + TAILN; b < NB; b++) { const q = i * NB + b, w = U[q] * k; t += w; U[q] -= w; } const x = p[0], a = s3(-.078, -.012, x), c = s3(-.012, .052, x); U[i * NB + BI.sp1] += t * (1 - a); U[i * NB + BI.sp2] += t * a * (1 - c); U[i * NB + BI.chest] += t * a * c; });
  return U;
}
/** four strongest, as bytes adding up to 255 */
export const top4 = (get) => { const l = []; for (let b = 0; b < NB; b++) { const w = get(b); if (w > .004) l.push([w, b]); } l.sort((a, b) => b[0] - a[0]); l.length = min(l.length, 4); const s = l.reduce((a, q) => a + q[0], 0), I = [0, 0, 0, 0], W = [0, 0, 0, 0]; let t = 0; l.forEach(([w, b], i) => { I[i] = b; W[i] = Math.round(w / s * 255); t += W[i]; }); W[0] += 255 - t; return [I, W]; };
/** the longest and the widest a lock can be */
export const REACH = .16, WIDEST = .006;
