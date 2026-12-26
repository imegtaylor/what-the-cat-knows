// Many trees.  Each frame only those in sight are drawn, and each only as well as it can be seen: the ones at arm's length finger by finger, the ones on the hill with a few broad strokes.
// While one drawing of a tree takes over from the other, the two share its dots between them, so that nobody sees it happen.
import * as T from 'three';
import { mat } from './gfx.js';
import { spruce } from './spruce.js';
const made = new Map();
/** the same few trees serve every place */
const shape = (seed, slim, lod) => { const k = seed + '|' + slim + '|' + lod; if (!made.has(k)) made.set(k, spruce(seed, { lod, slim }).geo()); return made.get(k); };
const share = o => ({ ...o, solo: 1, defs: { ...(o.defs || {}), GIVE: '1.' }, vhead: (o.vhead || '') + 'in float aF;flat out float vF;', vert: 'vF=aF;' + (o.vert || ''), head: 'flat in float vF;' + (o.head || ''), surf: 'if(vF<1.){float q_=fract(ign(gl_FragCoord.xy+5.)+uSs.y);if(vF>0.?q_>=vF:q_<1.+vF)discard;}' + o.surf });
const m4 = new T.Matrix4(), fr = new T.Frustum(), sp = new T.Sphere();
/** how far off, in heights of the tree, one drawing gives way to the next */
const STEP = [[6.5, 8], [2.1, 2.6], [.62, .78]];
/** which trees grow when nobody says otherwise: [seed, how wide] */
export const KINDS = [[7, 1.12], [13, .98], [23, 1.05]];
export class Grove {
  /** list: [x, y, z, how wide, how high, turned how far]; o: what they look like (the text of a material, with `needles(...)` in it); kinds: [seed, slim] of each sort */
  constructor(list, o, { kinds = KINDS, most = 3 } = {}) {
    this.l = list.map(([x, y, z, w, h, a], i) => ({ x, y, z, w, h, k: i % kinds.length, m: new T.Matrix4().makeTranslation(x, y, z).multiply(m4.makeRotationZ(a)).multiply(new T.Matrix4().makeScale(w, w, h)) })); this.g = new T.Group(); this.most = most;
    const near = mat(share(o)), far = mat(share({ ...o, surf: o.surf.replace(/needles\([^;]*;/, 'fans(vA);') }));
    this.o = kinds.map(([seed, slim], k) => { const n = this.l.filter(t => t.k === k).length; return [0, 1, 2, 3].slice(0, most + 1).map(lod => { const g = shape(seed, slim, lod), q = new T.BufferGeometry(); q.index = g.index; for (const a in g.attributes) q.setAttribute(a, g.attributes[a]); const f = new T.InstancedBufferAttribute(new Float32Array(Math.max(n, 1)), 1); f.setUsage(T.DynamicDrawUsage); q.setAttribute('aF', f); const o = new T.InstancedMesh(q, lod > 1 ? near : far, Math.max(n, 1)); o.instanceMatrix.setUsage(T.DynamicDrawUsage); o.frustumCulled = false; o.count = 0; o.userData.grove = 1; this.g.add(o); return o; }); });
    this.all();
  }
  /** all of them at once, for pictures that are only taken one time */
  all(lod = 1) { for (const k of this.o) for (const o of k) o.count = 0; for (const t of this.l) this.put(t, lod, 1); this.done(); }
  put(t, lod, f) { const o = this.o[t.k][lod]; t.m.toArray(o.instanceMatrix.array, o.count * 16); o.geometry.attributes.aF.array[o.count++] = f; }
  done() { for (const k of this.o) for (const o of k) { o.visible = o.count > 0; if (o.count) { o.instanceMatrix.needsUpdate = true; o.geometry.attributes.aF.needsUpdate = true; } } }
  /** c: the camera */
  tick(c) {
    c.updateMatrixWorld(); fr.setFromProjectionMatrix(m4.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); const e = c.position, zoom = Math.tan(c.fov * Math.PI / 360) / .53; for (const k of this.o) for (const o of k) o.count = 0; this.close = 9;
    for (const t of this.l) {
      sp.center.set(t.x, t.y, t.z + t.h * .5); sp.radius = t.h * .56; if (!fr.intersectsSphere(sp)) continue;
      const dz = Math.max(t.z - e.z, 0, e.z - t.z - t.h); this.close = Math.min(this.close, Math.hypot(t.x - e.x, t.y - e.y, dz) - .20 * t.w); const d = Math.max(0, Math.hypot(t.x - e.x, t.y - e.y, dz) - .10 * t.w) / t.h * zoom; let lod = 0; for (let i = 0; i < this.most; i++) { const [a, b] = STEP[i]; if (d < a) { lod = i + 1; continue; } if (d < b) { const f = (b - d) / (b - a); this.put(t, i + 1, f); this.put(t, i, f - 1); lod = -1; } break; }
      if (lod >= 0) this.put(t, lod, 1);
    }
    this.done();
  }
}
