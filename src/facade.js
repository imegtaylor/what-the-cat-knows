// The back of the house, as somebody small sees it from the snow: boards, stones, a green door, windows with a room behind them, icicles.
import * as T from 'three';
import { Geo, rng, PI, TAU, cos, sin, abs, min, max, hypot, clamp, mix, S3, add, sub, mul, dot, cross, len, norm, linspace } from './lib.js';
import { u, mat } from './gfx.js';
import { Kit } from './props.js';
import { mesh } from './build.js';
import { GLINT } from './snow.js';
const PAINT = 0, STONE = 1, BRASS = 2, GLASS = 3, SNOW = 4, NEEDLE = 5, LAMP = 6, BRICK = 7, ICE = 8, DOOR = 9;
const W0 = [.500, .490, .460], TRIM = [.700, .695, .670], GREEN = [.030, .115, .068], STONES = [[.30, .30, .31], [.36, .345, .33], [.25, .26, .28], [.41, .39, .365]], SN = [.84, .885, .955], GOLD = [.72, .47, .17];
export const LANTERN = [.98, .30, 1.98], EAVE = 5.02;
/** three windows: x, bottom, width, height */
export const WIN = [[-2.75, 1.62, 1.30, 1.72], [0, 3.42, 1.00, 1.20], [2.75, 1.62, 1.30, 1.72]];
const ANN = 1e-3;
/** a row of boards from z0 to z1, leaving room for whatever is in the way; each leans out a little over the next */
function boards(k, x0, x1, z0, z1, holes, r) {
  const e = .128; for (let z = z0; z < z1 - .02; z += e) { const t = min(z + e, z1); let S = [[x0, x1]]; for (const [a, b, c, d] of holes) if (t > c + .01 && z < d - .01) S = S.flatMap(([p, q]) => b <= p || a >= q ? [[p, q]] : [[p, a], [b, q]].filter(s => s[1] - s[0] > .01));
    for (const [p, q] of S) { let x = p; while (x < q - .001) { const L = min(q, x + r.u(2.2, 4.4)), y0 = .021, y1 = .004, c = W0.map(v => v * r.u(.955, 1.03)), id = r(); const X = q - L < .5 ? q : L; k.grid(2, 9, (i, j) => [mix(x + .0012, X - .0012, j / 8), i ? y1 : y0, i ? t : z], { a: [...c, PAINT + .4 * id], flip: true }); k.grid(2, 2, (i, j) => [mix(x, X, j), i ? y0 : 0, z], { a: [...c.map(v => v * .45), PAINT], flip: true }); x = X; } } }
}
/** a block of stone, not quite square */
const stone = (k, c, s, r) => { const w_ = r.u(.72, 1.10), col = STONES[r.i(STONES.length)].map(v => v * w_); k.B(c, s, col, STONE + .4 * r(), min(.022, .24 * min(...s)), r.n(0, .012)); };
/** a soft heap of snow lying on a ledge */
function drift(k, x0, x1, y0, y1, z, h, r, o = {}) { const n = max(4, Math.ceil((x1 - x0) / .05)), m = 9, a = r() * 9, b = r() * 9; k.grid(n + 1, m, (i, j) => { const q = i / n, t = j / (m - 1), e = clamp(min(q, 1 - q) * n / 2.2), s = sin(PI * clamp(t * .94 + .03)) ** .55, x = mix(x0, x1, q), w = 1 + .16 * sin(x * 9 + a) + .10 * sin(x * 23 + b); return [x, mix(y0 - .006, y1 + .018 * sin(x * 7 + b) + .012, t), z + h * s * Math.sqrt(e) * w - (t > .93 ? .010 : 0)]; }, { a: [...SN, SNOW], ...o }); }
function icicle(k, p, L, R, r) { const n = 7, w = r() * 6; k.lathe(linspace(0, 1, n).map(t => R * (1 - t) ** .8 * (1 + .16 * sin(t * 26 + w)) + .0004), linspace(0, 1, n).map(t => -L * t), p, 7, [.62, .74, .88, ICE]); }
export function facade(on, mv) {
  const g = new T.Group(), k = new Kit(), r = rng(77), X = 4.7, ST = .46;
  const holes = WIN.map(([x, z, w, h]) => [x - w / 2 - .09, x + w / 2 + .09, z - .05, z + h + .10]).concat([[-.66, .66, 0, 2.86]]);
  boards(k, -X, X, .46, 5.0, holes, r);
  // what is behind the boards, so that no crack shows the sky; and the sides of the house, which nobody visits
  k.B([0, -.16, 2.6], [2 * X, .18, 5.2], W0.map(v => v * .4), PAINT, 0); for (const s of [-1, 1]) k.grid(2, 2, (i, j) => [s * X, -6.9 * j, .4 + 4.75 * i], { a: [...W0, PAINT + .5], flip: s > 0 });
  for (const s of [-1, 1]) { k.B([s * (X - .01), .022, 2.72], [.16, .050, 4.56], TRIM, PAINT, .006); k.B([s * (X + .02), -.06, 2.72], [.045, .16, 4.56], TRIM, PAINT, .006); }
  k.B([0, .030, 4.93], [2 * X, .055, .26], TRIM, PAINT, .006); k.B([0, .060, 4.80], [2 * X, .030, .035], TRIM, PAINT, .006); k.B([0, .040, .475], [2 * X, .070, .07], TRIM, PAINT, .008);
  // the stones it stands on
  { let z = -.10; for (const h of [.17, .20, .19]) { let x = -X - .02; while (x < X) { const w = r.u(.22, .50); if (abs(x + w / 2) > 1.22) stone(k, [x + w / 2, .015 + r.n(0, .006), z + h / 2], [w - .012, .16, h - .012], r); x += w; } z += h; } k.B([0, -.02, .17], [2 * X, .10, .62], [.17, .165, .16], STONE, 0); }
  // windows
  WIN.forEach(([x, z, w, h], id) => {
    const T_ = .085, y = .030; k.B([x - w / 2 - T_ / 2 - .004, y, z + h / 2], [T_ + .02, .060, h + .02], TRIM, PAINT, .006); k.B([x + w / 2 + T_ / 2 + .004, y, z + h / 2], [T_ + .02, .060, h + .02], TRIM, PAINT, .006); k.B([x, y + .008, z + h + .062], [w + .27, .078, .125], TRIM, PAINT, .008); k.B([x, y + .030, z + h + .135], [w + .34, .125, .030], TRIM, PAINT, .008); k.B([x, y + .034, z - .028], [w + .26, .135, .046], TRIM, PAINT, .008);
    k.grid(2, 2, (i, j) => [x + (j - .5) * w, -.022, z + i * h], { a: (i, j) => [id, j, i, GLASS], flip: true });
    for (const s of [-1, 1]) { k.B([x + s * (w / 2 - .018), .000, z + h / 2], [.040, .045, h], TRIM, PAINT, .004); k.B([x, .000, s < 0 ? z + .022 : z + h - .018], [w, .045, .044], TRIM, PAINT, .004); } k.B([x, .012, z + h * .5], [w, .050, .044], TRIM, PAINT, .005);
    const nx = id === 1 ? 2 : 3; for (let i = 1; i < nx; i++) k.B([x + w * (i / nx - .5), -.004, z + h / 2], [.017, .030, h], TRIM, PAINT, .003); for (const q of [.25, .75]) k.B([x, -.004, z + h * q], [w, .030, .017], TRIM, PAINT, .003);
    for (const s of [-1, 1]) { const sx = x + s * (w / 2 + .125 + .19), hw = .345, zc = z + h / 2 + .02, hh = h + .10; for (const q of [-1, 1]) k.B([sx + q * (hw / 2 - .024), .045, zc], [.048, .034, hh], GREEN, DOOR, .004); for (const q of [-1, 0, 1]) k.B([sx, .045, zc + q * (hh / 2 - .032)], [hw, .034, .064], GREEN, DOOR, .004); for (let q = -hh / 2 + .085; q < hh / 2 - .07; q += .044) if (abs(q) > .045) k.F([[-.5, .030, q + .034], [.5, .030, q + .034], [.5, .056, q], [-.5, .056, q]].map(p => [sx + p[0] * (hw - .09), p[1], zc + p[2]]), [[3, 2, 1, 0]], GREEN, DOOR); }
    drift(k, x - w / 2 - .11, x + w / 2 + .11, .012, .125, z - .006, .070, r); drift(k, x - w / 2 - .15, x + w / 2 + .15, .000, .115, z + h + .150, .050, r); if (id !== 1) for (let i = 0; i < 9; i++) icicle(k, [x + r.u(-.5, .5) * (w + .25), .115, z + h + .125], r.u(.04, .15), r.u(.005, .010), r);
  });
  // the door
  { const w = .96, z0 = ST + .045, h = 2.05, B = (c, s, b = .004) => k.B(c, s, GREEN, DOOR, b), y = .012; B([0, y - .016, z0 + h / 2], [w, .030, h], 0);
    for (const s of [-1, 1]) B([s * (w / 2 - .062), y + .006, z0 + h / 2], [.124, .030, h]); B([0, y + .006, z0 + h / 2 + .35], [.115, .030, h - .70]); for (const [q, d] of [[h - .062, .124], [h * .735, .10], [h * .385, .15]]) B([0, y + .006, z0 + q], [w, .030, d]);
    for (const s of [-1, 1]) for (const [a, b] of [[h * .435 + .012, h * .71 - .012], [h * .76 + .012, h - .136]]) { const cx = s * .213, hw = .152; k.B([cx, y + .004, z0 + (a + b) / 2], [2 * hw - .062, .026, b - a - .062], GREEN, DOOR, .012); }
    k.B([-w / 2 + .075, y + .030, z0 + h * .50], [.050, .008, .21], GOLD, BRASS, .003); k.O([-w / 2 + .075, y + .070, z0 + h * .52], .029, GOLD, BRASS, 3, [1, .85, 1]); k.Y([[-w / 2 + .075, y + .028, z0 + h * .52], [-w / 2 + .075, y + .055, z0 + h * .52]], .010, GOLD, BRASS, 12); k.B([-w / 2 + .075, y + .035, z0 + h * .435], [.008, .003, .020], [.02, .02, .02], PAINT, 0);
    // its frame, and a light over it
    for (const s of [-1, 1]) { k.B([s * .565, .040, z0 + h / 2 + .02], [.135, .080, h + .06], TRIM, PAINT, .006); for (const q of [-.030, 0, .030]) k.B([s * .565 + q, .082, z0 + h / 2 + .06], [.012, .010, h - .34], TRIM.map(v => v * .93), PAINT, .002); k.B([s * .565, .050, z0 + .075], [.155, .10, .15], TRIM, PAINT, .006); k.B([s * .565, .050, z0 + h - .03], [.155, .10, .07], TRIM, PAINT, .006); }
    k.grid(2, 2, (i, j) => [(j - .5) * w, .006, z0 + h + .040 + i * .185], { a: (i, j) => [3, j, i, GLASS], flip: true }); k.B([0, .040, z0 + h + .020], [w + .02, .070, .036], TRIM, PAINT, .004); for (let i = 1; i < 5; i++) k.B([w * (i / 5 - .5), .020, z0 + h + .13], [.016, .030, .19], TRIM, PAINT, .002); k.B([0, .055, z0 + h + .285], [1.31, .115, .120], TRIM, PAINT, .006); for (let i = 0; i < 27; i++) k.B([-.60 + i * 1.2 / 26, .120, z0 + h + .255], [.024, .026, .036], TRIM, PAINT, .002); k.B([0, .080, z0 + h + .365], [1.42, .185, .042], TRIM, PAINT, .010); drift(k, -.70, .70, .010, .170, z0 + h + .383, .066, r);
    k.B([0, .060, ST + .022], [1.05, .16, .044], [.24, .19, .15], STONE, .008);
    // a wreath: real twigs, berries, a bow
    const c = [0, .062, z0 + h * .735], R = .200, gn = new Geo(); for (let i = 0; i < 3600; i++) { const a = r() * TAU, b = r() * TAU, rr = .034 * Math.sqrt(r()), o = [(R + rr * cos(b)) * cos(a), .018 + rr * sin(b) * .8, (R + rr * cos(b)) * sin(a)], tn = [-sin(a), 0, cos(a)], ou = [cos(b) * cos(a), max(-.1, sin(b)), cos(b) * sin(a)], d = norm(add(add(mul(tn, .85), ou, r.u(.55, 1.3)), [r.n(0, .16), r.n(.05, .14), r.n(0, .16)])), L = r.u(.034, .062), sd = norm(cross(d, [r.n(), 1.5, r.n()])), q = add(c, o), v = r.u(.55, 1.35), cl = [.034 * v, .098 * v, .046 * v, NEEDLE]; const n = norm(add(ou, [0, .8, 0])), p0 = gn.v(add(q, sd, .0019), n, cl), p1 = gn.v(add(q, sd, -.0019), n, cl), p2 = gn.v(add(q, d, L), n, cl.map((e, i) => i < 3 ? e * 1.5 : e)); gn.i.push(p0, p1, p2); } k.put(gn, new T.Matrix4());
    k.Y(linspace(0, TAU, 40).map(a => [c[0] + R * cos(a), c[1] + .012, c[2] + R * sin(a)]), .017, [.030, .030, .018], NEEDLE, 7); for (let i = 0; i < 22; i++) { const a = r() * TAU, q = R + r.u(-.030, .034); k.O([c[0] + q * cos(a), c[1] + .046 + r.n(0, .005), c[2] + q * sin(a)], r.u(.0075, .0110), [.52, .018, .016], DOOR, 2); }
    for (const s of [-1, 1]) { k.grid(13, 5, (i, j) => { const t = i / 12, a = t * TAU, X_ = s * .070 * (1 - cos(a)) * .62, Z_ = .034 * sin(a) * (1 + .4 * t); return [c[0] + X_, c[1] + .062 + (j / 4 - .5) * .040 + .012 * sin(a * .5), c[2] - R + Z_ + .008]; }, { a: [.50, .022, .020, DOOR] }); k.grid(9, 4, (i, j) => { const t = i / 8; return [c[0] + s * (.012 + .046 * t) + (j / 3 - .5) * .036 * (1 + .3 * t), c[1] + .068 + .012 * sin(t * 7 + s), c[2] - R - .155 * t]; }, { a: [.47, .020, .018, DOOR] }); } k.O([c[0], c[1] + .076, c[2] - R + .006], .017, [.52, .024, .020], DOOR, 2, [1.1, .8, 1]); for (let i = 0; i < 60; i++) { const a = r.u(.15, PI - .15), q = R + r.u(-.03, .032); k.O([c[0] + q * cos(a), c[1] + .030 + r.u(0, .022), c[2] + q * sin(a) + .018], r.u(.006, .015), SN, SNOW, 1, [1.3, 1, .6]); } }
  // the lantern
  { const [x, y, z] = LANTERN; k.B([x, .036, z + .10], [.10, .030, .22], [.035, .032, .030], BRASS, .008); k.Y([[x, .05, z + .16], [x, .16, z + .24], [x, y, z + .225], [x, y, z + .17]], .009, [.035, .032, .030], BRASS, 8); k.L([0, .035, .082, .088, .020, .012, 0], [.165, .160, .110, .100, .100, .10, .1], [x, y, z], [.035, .032, .030], BRASS, 6); k.L([0, .070, .074, 0], [-.105, -.105, -.090, -.088], [x, y, z], [.035, .032, .030], BRASS, 6); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; k.Y([[x + .070 * cos(a), y + .070 * sin(a), z - .09], [x + .080 * cos(a), y + .080 * sin(a), z + .105]], .0042, [.035, .032, .030], BRASS, 5); } k.L([.064, .073], [-.088, .100], [x, y, z], [1, .62, .28], LAMP, 6); k.L([0, .011, .010, .006, 0], [-.088, -.088, -.02, -.010, -.008], [x, y, z], [1, .9, .7], LAMP + .4, 10); k.L([0, .060, .080, .072, .018, 0], [.176, .172, .140, .118, .118, .118], [x, y, z], SN, SNOW, 14); }
  // the step: boards under snow
  { for (let i = 0; i < 9; i++) k.B([0, .070 + i * .133, ST - .024], [2.56, .124, .042], [.27, .205, .155].map((v, q, a) => v * (.90 + .12 * ((i * 7) % 3) / 2)), DOOR + .3, .005); k.B([0, 1.215, ST - .115], [2.56, .030, .15], [.24, .185, .14], DOOR + .3, .005); for (let x = -1.2; x < 1.25; x += .30) stone(k, [x, 1.14, .13], [.29, .15, .33], r); for (const s of [-1, 1]) for (let y = .15; y < 1.1; y += .27) stone(k, [s * 1.23, y, .16], [.13, .26, .42], r);
    // snow on it, trodden thin from the flap to the edge
    k.grid(56, 34, (i, j) => { const x = -1.30 + 2.60 * i / 55, y = .10 + 1.18 * j / 33, e = clamp(min(1.30 - abs(x), 1.28 - y) / .055), way = 1 - .72 * S3(.27, .10, abs(x + .03 * sin(y * 5))) , n = .5 + .5 * sin(x * 5 + 1) * sin(y * 6 + 2); return [x * (1 + .006 * (1 - e)), y + .010 * (1 - e), ST - .010 - .07 * (1 - e) ** 3 + (.050 + .030 * n) * Math.sqrt(e) * way + .012 * S3(.35, .10, y)]; }, { a: [...SN, SNOW] }); for (let i = 0; i < 17; i++) icicle(k, [r.u(-1.25, 1.25), 1.245, ST - .035], r.u(.03, .11), r.u(.004, .008), r); }
  // the edge of the roof, thick with snow, and what hangs from it
  { k.B([0, .30, 5.045], [2 * X + .7, .62, .030], TRIM.map(v => v * .9), PAINT, .004); k.B([0, .625, 5.090], [2 * X + .7, .028, .150], TRIM, PAINT, .005); const n = 190; k.grid(n + 1, 16, (i, j) => { const x = -X - .38 + (2 * X + .76) * i / n, t = j / 15, w = .9 + .16 * sin(x * 1.7 + 1) + .10 * sin(x * 4.9), q = clamp((t - .30) / .70), a = min(1, t / .30) * PI * .62; return t < .30 ? [x, .64 - .02 + .085 * w * sin(a), 5.10 + .13 * w * (1 - cos(a))] : [x, .64 - 4.3 * q, 5.10 + .13 * w * 1.36 + .02 + 3.45 * q + .05 * sin(x * 1.1 + q * 7) * q]; }, { a: [...SN, SNOW] });
    k.grid(2, 2, (i, j) => [(j * 2 - 1) * (X + .35), .62 - 4.3 * i, 5.05 + 3.45 * i], { a: [.09, .085, .085, PAINT] }); for (let i = 0; i < 150; i++) { const x = r.u(-X - .3, X + .3), c = .5 + .5 * sin(x * 2.3) * sin(x * .9 + 1); icicle(k, [x, .640, 5.035], r.u(.04, .16) + .34 * c * r() ** 2, r.u(.006, .012) * (1 + .8 * c), r); }
    // the gutter pipe and the chimney
    k.Y([[X - .22, .60, 5.0], [X - .22, .16, 4.72], [X - .22, .085, 4.55], [X - .22, .085, .62], [X - .22, .20, .50]], .040, TRIM, PAINT, 12); for (const z of [1.2, 2.9, 4.3]) k.B([X - .22, .06, z], [.115, .060, .030], TRIM, PAINT, .003);
    const cx = 2.5, cy = -2.2, cz = 6.7; k.B([cx, cy, cz + .75], [.86, .62, 2.7], [.33, .125, .085], BRICK, .002); k.B([cx, cy, cz + 2.08], [.98, .74, .12], [.30, .115, .080], BRICK, .004); drift(k, cx - .48, cx + .48, cy - .36, cy + .36, cz + 2.14, .13, r); }
  // two small trees in pots, either side
  const pots = []; for (const s of [-1, 1]) { const p = [s * 1.02, .46, ST + .02]; k.L([0, .115, .125, .155, .170, .168, .150, 0], [0, 0, .02, .20, .215, .25, .255, .235], p, [.40, .165, .095], STONE + .2, 28); k.L([0, .10, .148, 0], [.275, .268, .240, .24], p, SN, SNOW, 20); pots.push([p[0], p[1], p[2] + .23]); }
  const L = LANTERN.map(v => v.toFixed(3)).join(), head = `uniform vec3 uOn;
// a lit room, seen through the pane: walls, floor and ceiling worked out from where the eye is
vec3 room(vec3 P,vec3 V,float id,vec2 uv){vec3 d=-V;d.y=min(d.y,-.05);float cx=id<.5?-2.75:id<1.5?0.:id<2.5?2.75:0.,z0=id<.5||id>1.5&&id<2.5?.95:id<1.5?2.95:.5,w=id>2.5?.62:1.75,h=2.55,dp=id>2.5?1.6:2.7;vec3 p=P-vec3(cx,0.,z0);
float tx=(d.x>0.?w-p.x:-w-p.x)/(abs(d.x)<1e-4?1e-4:d.x),ty=-dp/d.y,tz=(d.z>0.?h-p.z:-p.z)/(abs(d.z)<1e-4?1e-4:d.z),t=min(tx,min(ty,tz));vec3 q=p+d*t;vec3 c;if(t==tz)c=d.z>0.?vec3(.78,.62,.44):vec3(.20,.09,.045)*(.8+.4*step(.5,fract(q.x*4.)));else{vec2 k=t==ty?q.xz:q.yz;c=vec3(.66,.46,.28)*(.92+.08*sin(k.x*42.));c=mix(c,vec3(.72,.62,.50),step(k.y,.85));c*=1.-.35*exp(-abs(k.y-.85)*60.);if(t==ty&&id<2.5&&abs(k.x-.25)<.42&&abs(k.y-1.62)<.30)c=mix(vec3(.30,.17,.07),vec3(.16,.26,.33)+.12*sin(k.x*9.+k.y*5.),step(abs(k.x-.25),.37)*step(abs(k.y-1.62),.25));}
vec3 lm=vec3(id<1.?-.9:.8,-dp*.72,1.45);float l=1./(1.+1.5*dot(q-lm,q-lm)),sh=ss(.30,.22,length((p+d*(-(p.y-lm.y)/min(d.y,-.05))-lm).xz*vec2(1.,1.25)));c=c*(.30+1.9*l)+vec3(1.,.74,.42)*sh*1.6;
if(id<2.5){float e=abs(uv.x-.5)*2.,f=.70+.06*sin(uv.y*7.)+.10*ss(.55,.0,uv.y),cu=ss(f-.012,f+.012,e+.018*sin(uv.y*23.));c=mix(c,vec3(.52,.065,.045)*(.42+.40*abs(sin(uv.x*70.+sin(uv.y*6.)*.6)))*1.15,cu);}return c;}
float brick(vec2 p,out float id){p/=vec2(.215,.075);p.x+=.5*mod(floor(p.y),2.);id=h12(floor(p));vec2 f=abs(fract(p)-.5);return min((.5-f.x)*.215,(.5-f.y)*.075);}`;
  const m = mat({ defs: { FLAT: 1 }, uni: { uOn: on }, head: GLINT + head, surf: `float K=floor(vA.w+.05),fr_=vA.w-K,n=fbm(vP*vec3(7.,7.,7.),4),fi=vn(vP*230.);vec3 a=vA.rgb,Lm=vec3(${mv});float gl=0.,sp_=.04,ro_=.7;s.sp=0.;vec3 em=vec3(0);
if(K==0.){float gr=fbm(vec3(vP.x*2.2+fr_*31.,vP.y*2.,vP.z*(abs(s.G.x)>.6?16.:46.)),4);if(abs(s.G.x)>.6){float c=fract(vP.z/.128);a*=mix(.55,1.,ss(0.,.10,c));}a*=.88+.22*gr+.06*fi;a=mix(a,a*vec3(.70,.72,.76),ss(.62,.80,fbm(vP*vec3(1.6,1.6,.7)+4.,4))*.45);a*=mix(.66,1.,ss(.42,1.10,vP.z));s.N=bump(s.G,s.P,gr*.0016+fi*.00018,1.);ro_=.55;}
else if(K==1.){float v=fbm(vP*26.,5);a*=.62+.76*v+.10*fi;s.N=bump(s.G,s.P,v*.014+fi*.0006,1.);}
else if(K==2.){a*=.75+.4*n;ro_=.28;sp_=.6;}
else if(K==4.){s.N=bump(s.G,s.P,n*.020+fbm(vP*52.,3)*.0022,1.);a=vA.rgb*(.92+.10*n);ro_=.9;}
else if(K==7.){float id,e=brick(vec2(abs(s.G.x)>.5?vP.y:vP.x,vP.z),id);a=mix(vec3(.34,.32,.30),a*(.65+.75*id),ss(.004,.008,e))*(.75+.45*fbm(vP*30.,3));s.N=bump(s.G,s.P,ss(.003,.010,e)*.004,1.);}
else if(K==9.){float gr=fbm(vec3(vP.x*18.,vP.y*8.,vP.z*2.4),4);if(fr_>.2)gr=fbm(vec3(vP.x*2.4,vP.y*20.,vP.z*20.),4);a*=.80+.40*gr;s.N=bump(s.G,s.P,gr*.0010,1.);ro_=fr_>.2?.75:.34;sp_=.05;}
// settled snow: thin, on whatever faces up
if(K<3.||K>6.5&&K!=8.){float up=ss(.55,.85,s.G.z+(n-.5)*.35);a=mix(a,vec3(.82,.87,.95),up*.9);ro_=mix(ro_,.9,up);float ft=K==9.&&fr_<.2?0.:ss(.60,.74,fbm(vP*vec3(9.,9.,3.)+9.,4))*ss(1.1,.45,vP.z)*.45;a=mix(a,vec3(.74,.80,.90),ft);}
vec3 N=s.N,V=s.V;float d=max(dot(N,Lm),0.),tE=(.62-vP.y)/Lm.y,ev=vP.z+tE*Lm.z,shd=vP.y<.60&&vP.z<5.03?1.-ss(4.86,5.16,ev):1.;if(vP.y<.25)for(int i=0;i<3;i++){float x0=i==0?-2.75:i==1?0.:2.75;shd*=1.;}d*=shd;
float ao=vP.y<1.3&&vP.z<5.?mix(.52,1.,ss(.0,.16,vP.z-.47))*mix(.62,1.,ss(5.02,4.45,vP.z)):1.;if(vP.z<.44)ao=mix(.55,1.,ss(-.05,.30,vP.z));if(K==4.)ao=mix(ao,1.,.7);
vec3 E=mix(vec3(.034,.046,.080),vec3(.054,.076,.142),.5+.5*N.z)*ao*(K==4.?1.:1.25)+vec3(.39,.475,.64)*d;vec3 lq=vec3(${L})-vP;float l2=dot(lq,lq);vec3 lw=lq*inversesqrt(l2);E+=vec3(1.,.56,.24)*.46*max(dot(N,lw)*.82+.18,0.)/(l2+.035)*mix(.6,1.,ao);
for(int i=0;i<4;i++){vec3 q=vec3(i==0?-2.75:i==1?0.:i==2?2.75:0.,.62,i==1?4.1:i==3?2.75:2.5)-vP;E+=vec3(1.,.62,.28)*(i==0?uOn.x:i==1?uOn.y:i==2?uOn.z:max(uOn.x,uOn.z)*.5)*.20*max(dot(N,normalize(q))*.5+.5,0.)/(dot(q,q)+.4);}
vec3 e=uKL[1].xyz-vP;E+=uKC[1]*max(dot(N,normalize(e))*.7+.3,0.)/(dot(e,e)+uKL[1].w);
vec3 H1=normalize(Lm+V),H2=normalize(lw+V);float p1=exp2(9.*(1.-ro_)+1.),fz=.04+.96*pow(1.-max(dot(N,V),0.),5.);vec3 sc=(vec3(.25,.325,.475)*shd*pow(max(dot(N,H1),0.),p1)*(p1+8.)/25.+vec3(1.,.56,.24)*.46/(l2+.035)*pow(max(dot(N,H2),0.),p1)*(p1+8.)/25.)*mix(sp_,1.,fz*.5);if(K==2.)sc*=a*2.2;
if(K==3.){float id=vA.r;vec2 uv=vA.gb;float w=id<.5?uOn.x:id<1.5?uOn.y:id<2.5?uOn.z:max(uOn.x,uOn.z);vec3 rf=vec3(.022,.034,.080)+vec3(.05,.07,.14)*ss(-.2,.6,reflect(-V,N).z);float fro=ss(.30,.62,fbm(vP*17.,5)*.62+ss(.26,.02,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)*1.3))*.55);vec3 c=w>.01?room(vP,V,id,uv)*w*1.25:vec3(0.);c=mix(c+vec3(.004,.006,.014),c*.55+vec3(.17,.22,.36)*.55*(.5+.5*d)+vec3(1.,.6,.3)*w*.10,fro*.62);em=c+rf*(.06+.94*fz)*(1.-fro*.5);a=vec3(0);sc*=.6;}
else if(K==5.){E*=.55+.45*n;a*=1.25;}else if(K==6.){em=fr_>.2?vec3(1.,.80,.45)*9.:vec3(1.,.55,.20)*(1.5+2.6*exp(-abs(vP.z-${LANTERN[2].toFixed(2)})*14.));a=vec3(0);}
else if(K==8.){float f=pow(1.-abs(dot(N,V)),2.);em=vec3(.10,.15,.27)*(.35+f)+E*vec3(.55,.68,.85)*(.22+.5*f)+vec3(.9,.95,1.)*pow(max(dot(N,H1),0.),60.)*1.2;a=vec3(0);}
else if(K==4.){vec3 gl=vec3(.8,.9,1.)*(.25+shd);em=gl*glints(vP,V,Lm,N,distance(uEye,vP))*.8;}
s.alb=vec3(0);s.em=a*E+sc+em;` });
  g.add(mesh(k, m)); g.userData = { pots, mat: m }; return g;
}
