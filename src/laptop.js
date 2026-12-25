// The laptop, left open on the floor by the sofa, still warm.  Its screen is a page he can type on, in his way.
import * as T from 'three';
import { u, mat } from './gfx.js';
import * as P from './props.js';
import { paint } from './extras.js';
import { mesh } from './build.js';
import { MONO } from './letters.js';
export const LAP = { x: .42, y: -2.62, z: .001, w: .345, d: .24 };
const DARK = [.030, .032, .036], ALU = [.42, .43, .45], KEY = [.012, .012, .014];
export class Laptop {
  constructor() {
    const g = this.g = new T.Group(), k = new P.Kit(), { w, d } = LAP; g.position.set(LAP.x, LAP.y, LAP.z); k.B([0, 0, .008], [w, d, .016], ALU, 1, .004); k.B([0, .022, .0164], [w - .040, .112, .0012], DARK, 0, .0004); for (let r = 0; r < 5; r++) for (let i = 0; i < 13; i++) { const wide = r === 4 && i > 3 && i < 9; if (r === 4 && i > 4 && i < 9) continue; const s = .0215, x = (i - 6) * .0232; k.B([wide ? 0 + .0116 * 0 : x, .066 - r * .0216, .0182], [wide ? .112 : s * .90, .0186, .0030], KEY, 0, .0010); } k.B([0, -.074, .0166], [.108, .066, .0008], ALU.map(v => v * .86), 1, .0003);
    // the lid leans back; its picture faces the room
    const lid = this.lid = new T.Group(), q = new P.Kit(); q.B([0, .0035, .112], [w, .007, .224], ALU, 1, .003); q.B([0, -.0006, .112], [w - .006, .0014, .218], DARK, 0, .0006); lid.add(mesh(q, paint())); lid.position.set(0, d / 2 - .004, .014); lid.rotation.x = -.30; g.add(mesh(k, paint()), lid);
    const c = this.c = document.createElement('canvas'); c.width = 640; c.height = 400; this.x = c.getContext('2d'); const t = this.t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; this.on = u(1); const s = new T.PlaneGeometry(w - .022, .204); s.setAttribute('aux', new T.BufferAttribute(new Float32Array(16), 4)); const uv = s.attributes.uv; for (let i = 0; i < 4; i++) { s.attributes.aux.setXY(i, uv.getX(i), uv.getY(i)); }
    this.face = new T.Mesh(s, mat({ defs: { FLAT: 1 }, uni: { uTx: u(t), uOn: this.on }, head: 'uniform sampler2D uTx;uniform float uOn;', surf: 'vec3 c=texture(uTx,vA.xy).rgb;s.em=(c*c*1.7+vec3(.006,.012,.009))*uOn;' })); this.face.rotation.x = Math.PI / 2; this.face.position.set(0, -.0016, .113); lid.add(this.face); this.lines = []; this.reset(); this.bt = 0;
  }
  reset() { this.lines = [['cat@house:~$ ', '']]; this.old = null; this.draw(); }
  /** turned so that it faces the room */
  static facing(g) { g.rotation.z = Math.PI; }
  key(s) { const l = this.lines[this.lines.length - 1]; l[1] += s; this.draw(); }
  out(a, b = '') { this.lines.push([a, b]); if (this.lines.length > 9) this.lines.shift(); this.draw(); }
  draw(cur = true) { const x = this.x, h = 40; x.fillStyle = '#04100a'; x.fillRect(0, 0, 640, 400); x.font = `600 27px ${MONO}`; x.textBaseline = 'alphabetic'; let y = 48; const W = 36; let X = 0; for (const [a, b] of this.lines) { const s = a + b; for (let i = 0; i < Math.max(1, s.length); i += W) { const q = s.slice(i, i + W), n = Math.max(0, Math.min(q.length, a.length - i)); x.fillStyle = '#6dffa0'; x.fillText(q.slice(0, n), 26, y); x.fillStyle = '#eefcf0'; x.fillText(q.slice(n), 26 + n * 16.26, y); X = 26 + q.length * 16.26; y += h; } } if (cur) { x.fillStyle = '#6dffa0'; x.fillRect(X + 2, y - h - 23, 15, 29); } if (y > 400) { this.lines.shift(); if (this.lines.length) return this.draw(cur); } this.t.needsUpdate = true; }
  tick(dt) { this.bt += dt; const b = this.bt % 1.06 < .53; if (b !== this.b) { this.b = b; this.draw(b); } }
}
