// Everything drawn as letters.  The picture is made small and cut into cells, and every cell gets the letter whose ink lies most like the light in it.
// No picture of letters is loaded: they are written on a canvas with whatever typewriter face the phone has.
import * as T from 'three';
import { u, pass, V3 } from './gfx.js';
import { min, max, clamp } from './lib.js';
export const MONO = 'ui-monospace,"SF Mono",Menlo,Consolas,"Cascadia Mono","Roboto Mono","DejaVu Sans Mono",monospace';
const MORE = '─│┌┐└┘├┤┬┴┼█▌▄░▒▓●★♥→←↑↓°', CODE = new Map(); for (let i = 32; i < 127; i++) CODE.set(String.fromCharCode(i), i - 32); [...MORE].forEach((c, i) => CODE.set(c, 95 + i));
const LINES = { '─': 'lr', '│': 'ud', '┌': 'rd', '┐': 'ld', '└': 'ru', '┘': 'lu', '├': 'urd', '┤': 'uld', '┬': 'lrd', '┴': 'lru', '┼': 'lrud' };
/** all of them on one sheet, sixteen to a row, at exactly this size */
function sheet(w, h, weight = 700) {
  const c = document.createElement('canvas'); c.width = 16 * w; c.height = 8 * h; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#fff'; x.font = `${weight} 100px ${MONO}`; const adv = x.measureText('M').width / 100 || .6, fs = min(w / adv, h * .94), t = max(1, Math.round(w * .13)); x.font = `${weight} ${fs}px ${MONO}`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; const base = h * .5 + fs * .345;
  for (const [s, i] of CODE) { const X = i % 16 * w, Y = (i >> 4) * h, L = LINES[s], mx = X + Math.round((w - t) / 2), my = Y + Math.round((h - t) / 2); x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); if (L) for (const d of L) d === 'l' ? x.fillRect(X, my, mx - X + t, t) : d === 'r' ? x.fillRect(mx, my, X + w - mx, t) : d === 'u' ? x.fillRect(mx, Y, t, my - Y + t) : x.fillRect(mx, my, t, Y + h - my); else if (s === '█') x.fillRect(X, Y, w, h); else if (s === '▌') x.fillRect(X, Y, w >> 1, h); else if (s === '▄') x.fillRect(X, Y + (h >> 1), w, h); else x.fillText(s, X + w / 2, Y + base); x.restore(); } return c;
}
const tex = (img, w, h) => { const t = w ? new T.DataTexture(img, w, h, T.RGBAFormat, T.UnsignedByteType) : new T.CanvasTexture(img); t.flipY = false; t.colorSpace = T.NoColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = T.NearestFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
/** green, white, amber, blue, pink, red, faint, orange */
export const INK = { green: 0, white: 1, amber: 2, blue: 3, pink: 4, red: 5, faint: 6, orange: 7 };
const PAL = [[.42, 1, .52], [.93, .97, .92], [1, .78, .28], [.38, .90, 1], [1, .52, .86], [1, .38, .30], [.20, .50, .28], [1, .56, .18]];
export class Letters {
  constructor(view) {
    this.v = view;
    // where the ink of each letter lies: two across, three down
    const w = 24, h = 42, x = sheet(w, h).getContext('2d', { willReadFrequently: true }), d = x.getImageData(0, 0, 16 * w, 8 * h).data, C = []; let top = 0; for (let i = 0; i < 95; i++) { const q = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { let s = 0, n = 0; for (let y = r * 14 - (r ? 2 : 0); y < min(h, r * 14 + 16); y++) for (let X = c * 12 - (c ? 2 : 0); X < min(w, c * 12 + 14); X++) { s += d[4 * (((i >> 4) * h + y) * 16 * w + i % 16 * w + X)]; n++; } q.push(s / n / 255); } top = max(top, ...q); C.push(q); }
    const g = new Float32Array(4 * 128 * 2); C.forEach((q, i) => { for (let k = 0; k < 3; k++) { g[4 * i + k] = min(1, q[k] / top * 1.06); g[4 * (128 + i) + k] = min(1, q[3 + k] / top * 1.06); } }); const tg = new T.DataTexture(g, 128, 2, T.RGBAFormat, T.FloatType); tg.minFilter = tg.magFilter = T.NearestFilter; tg.needsUpdate = true;
    this.sh = pass('uniform sampler2D tA;uniform vec2 px;void main(){vec3 s=vec3(0);for(int i=0;i<4;i++)s+=textureLod(tA,uv0+(vec2(i&1,i>>1)-.5)*px,0.).rgb;o0=vec4(s*.25,1.);}', { tA: u(null), px: u(new T.Vector2()) });
    this.cell = pass(`precision highp sampler2D;uniform sampler2D tS,tG;void main(){ivec2 c=ivec2(gl_FragCoord.xy);float L[6];vec3 col=vec3(0);float mx=0.;
for(int r=0;r<3;r++)for(int q=0;q<2;q++){vec3 a=vec3(0);for(int i=0;i<4;i++)a+=texelFetch(tS,ivec2(c.x*4+q*2+(i&1),c.y*6+(2-r)*2+(i>>1)),0).rgb;a*=.25;col+=a;float l=max(dot(a,vec3(.35,.5,.15)),max(a.r,max(a.g,a.b))*.72);L[r*2+q]=l;mx=max(mx,l);}
col/=6.;if(mx<.035){o0=vec4(0);return;}vec3 A,B;for(int i=0;i<6;i++){float l=pow(L[i]/mx,1.7)*mx;l=mix(pow(l,.80)*.92,min(1.,pow(l,1.35)*1.30),ss(.12,.55,l));if(i<3)A[i]=l;else B[i-3]=l;}
float best=1e9;int b=0;for(int g=1;g<95;g++){vec3 p=A-texelFetch(tG,ivec2(g,0),0).rgb,q=B-texelFetch(tG,ivec2(g,1),0).rgb;float d=dot(p,p)+dot(q,q)+.030*h13(vec3(c,g));if(d<best){best=d;b=g;}}
vec3 h=col/max(max(col.r,max(col.g,col.b)),1e-3);h=mix(vec3(dot(h,vec3(.3333))),h,1.45);o0=vec4(clamp(h,0.,1.)*(.32+.68*ss(.02,.80,mx)),float(b)/255.);}`, { tS: u(null), tG: u(tg) });
    this.fin = pass(`precision highp int;uniform sampler2D tS,tC,tA,tB,tT,tR;uniform ivec4 bx;uniform ivec2 gd;uniform float amt,rw,t,full;uniform vec3 at,pal[8];
float ink(sampler2D s,int g,ivec2 l,ivec2 z){return texelFetch(s,ivec2((g&15)*z.x+l.x,(g>>4)*z.y+l.y),0).r;}
void main(){vec3 BG=vec3(.012,.022,.017);ivec2 z=bx.zw,p=ivec2(gl_FragCoord.xy)-bx.xy;ivec2 c=ivec2(floor(vec2(p)/vec2(z)));
if(p.x<0||p.y<0||c.x>=gd.x||c.y>=gd.y){o0=vec4(full>.5?mix(texelFetch(tR,ivec2(gl_FragCoord.xy),0).rgb,BG,step(.999,amt)):BG,1.);return;}
float hot=0.;if(amt<1.){float d=distance((vec2(c)+.5)*vec2(z),at.xy)/at.z+(h12(vec2(c))-.5)*.14,e=amt*1.22-d;if(e<0.){o0=vec4(texelFetch(tR,ivec2(gl_FragCoord.xy),0).rgb,1.);return;}hot=1.-ss(0.,.10,e);}
int row=gd.y-1-c.y;float dn=float(row)+h11(float(row))*2.-rw*float(gd.y+3);if(dn>0.){o0=vec4(BG,1.);return;}if(rw<1.)hot=max(hot,1.-ss(0.,3.,-dn));
ivec2 l=ivec2(p.x-c.x*z.x,z.y-1-(p.y-c.y*z.y));vec4 k=texelFetch(tC,c,0);int g=int(k.a*255.+.5);if(hot>.05){g=1+int(h13(vec3(c,floor(t*22.)))*93.);k.rgb=mix(k.rgb,vec3(.55,1.,.65),hot);}
vec2 q=(vec2(p)+.5)/vec2(z*gd);vec3 o=BG+textureLod(tS,q,0.).rgb*.13+k.rgb*ink(tA,g,l,z);
ivec2 tc=ivec2(c.x>>1,row>>1);vec4 x=texelFetch(tT,tc,0);if(x.a>0.){o=mix(o,BG,x.a);int n=int(x.r*255.+.5);if(n>0){ivec2 m=ivec2(p.x-tc.x*2*z.x,gd.y*z.y-1-p.y-tc.y*2*z.y);o=mix(o,pal[int(x.g*255.+.5)],ink(tB,n,m,z*2)*x.b);}}
o0=vec4(o,1.);}`, { tS: u(null), tC: u(null), tA: u(null), tB: u(null), tT: u(null), tR: u(null), bx: u(new T.Vector4()), gd: u(new T.Vector2()), amt: u(1), rw: u(1), t: u(0), full: u(0), at: u(V3()), pal: u(PAL.map(c => V3(...c))) });
    this.size();
  }
  /** cells to fit the screen, in whole pixels so that the letters are sharp */
  size() {
    const v = this.v, w = this.cw = max(4, Math.round(clamp(min(innerWidth, innerHeight) / 78, 4.6, 7.4) * v.W / innerWidth)), h = this.ch = Math.round(w * 1.8), cols = this.cols = max(2, Math.floor(v.W / w / 2) * 2), rows = this.rows = max(2, Math.floor(v.H / h / 2) * 2), O = { type: T.UnsignedByteType, format: T.RGBAFormat, depthBuffer: false, generateMipmaps: false }; for (const k of ['ta', 'tb', 'tt', 'cp', 'tc', 'big']) this[k] && this[k].dispose(); this.big = null;
    this.ta = tex(sheet(w, h)); this.tb = tex(sheet(2 * w, 2 * h, 600)); this.tw = cols / 2; this.th = rows / 2; this.D = new Uint8Array(4 * this.tw * this.th); this.tt = tex(this.D, this.tw, this.th); this.cp = new T.WebGLRenderTarget(cols * 4, rows * 6, { ...O, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); this.tc = new T.WebGLRenderTarget(cols, rows, { ...O, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
    const f = this.fin.uniforms; f.tA.value = this.ta; f.tB.value = this.tb; f.tT.value = this.tt; f.tS.value = this.cp.texture; f.tC.value = this.tc.texture; f.bx.value.set((v.W - cols * w) >> 1, (v.H - rows * h) >> 1, w, h); f.gd.value.set(cols, rows); this.W = v.W; this.H = v.H;
  }
  /** how the picture has to be made to be cut up like this: its size, and its shape on the screen */
  get tiny() { if (this.W !== this.v.W || this.H !== this.v.H) this.size(); return [this.cols * 4, this.rows * 6, this.cols * this.cw / (this.rows * this.ch)]; }
  /** where the finished picture goes first */
  into(small) { if (this.W !== this.v.W || this.H !== this.v.H) this.size(); if (small) return this.cp; return this.big ||= new T.WebGLRenderTarget(this.v.W, this.v.H, { type: T.UnsignedByteType, format: T.RGBAFormat, depthBuffer: false, generateMipmaps: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); }
  free() { if (this.big) { this.big.dispose(); this.big = null; } }
  /** amt: how much of the room has turned into letters, spreading from `at`; rows: how much of the page has been printed */
  show({ amt = 1, rows = 1, at = [.5, .5] }, small, t) { const v = this.v, f = this.fin.uniforms; if (!small) { this.sh.uniforms.tA.value = this.big.texture; this.sh.uniforms.px.value.set(.5 / this.cp.width, .5 / this.cp.height); v.blit(this.sh, this.cp); } this.cell.uniforms.tS.value = this.cp.texture; v.blit(this.cell, this.tc); this.tt.needsUpdate = true; f.amt.value = amt; f.rw.value = rows; f.t.value = t; f.full.value = small ? 0 : 1; f.tR.value = small ? this.cp.texture : this.big.texture; f.at.value.set(at[0] * v.W, (1 - at[1]) * v.H, Math.hypot(v.W, v.H)); v.blit(this.fin, null); }
  // ------------------------------------------------------------------ and real words, twice as large, on the same lattice
  clear() { this.D.fill(0); }
  put(x, y, s, ink = 0, b = 1, back = .82) { x = Math.round(x); y = Math.round(y); if (y < 0 || y >= this.th) return; for (const c of s) { if (x >= 0 && x < this.tw) { const i = 4 * (y * this.tw + x), n = CODE.get(c) ?? 31; this.D[i] = n; this.D[i + 1] = ink; this.D[i + 2] = 255 * b; this.D[i + 3] = max(this.D[i + 3], 255 * back); } x++; } }
  /** a dark patch behind words */
  shade(x, y, w, h, k = .7) { for (let j = max(0, y); j < min(this.th, y + h); j++) for (let i = max(0, x); i < min(this.tw, x + w); i++) { const q = 4 * (j * this.tw + i) + 3; this.D[q] = max(this.D[q], 255 * k); } }
}
