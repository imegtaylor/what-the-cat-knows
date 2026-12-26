// The sky of the other place, painted a strip at a time while nobody is looking.
import * as T from 'three';
import { pass, u } from './gfx.js';
/** The Milky Way as a camera sees it after half a minute: a bright middle low behind the tree, clouds of stars either side of a dark ragged lane, a few pink spots where stars are being born, and the air itself glowing a little over the horizon */
export const WAY = [.8550, -.3194, .4086];
const NEB = /* glsl */`vec3 nebula(vec3 d){vec3 n=vec3(${WAY.join()}),c0=normalize(vec3(.22,.93,.30));c0=normalize(c0-n*dot(c0,n));vec3 c1=cross(n,c0);float w=fbm(d*2.1+3.,5)-.5,w2=fbm(d*5.3+11.,5)-.5,b=dot(d,n)+w*.085+w2*.030,l=atan(dot(d,c1),dot(d,c0)),al=abs(l);
float arm=exp(-abs(b)/.105)*(.30+.70*exp(-al*al*.55)),bul=exp(-(l*l/.16+b*b/.020)),far_=exp(-abs(b)/.30)*.18;
vec3 q=vec3(l*2.2,b*9.,3.)+vec3(w2*1.6,w*2.4,0.);float cl=fbm(q*1.6+7.,7),cg=fbm(d*31.,5),du=1.-abs(2.*fbm(vec3(l*2.6+w*1.4,b*11.+w2*3.4,9.),7)-1.),d2=fbm(vec3(l*7.,b*26.,1.)+vec3(w2*5.,w*7.,0.),6);
float lane=sat(ss(.60,.93,du)*exp(-pow((b-.012-.030*sin(l*2.6))/.062,2.))*1.05+ss(.50,.74,d2)*exp(-pow(b/.125,2.))*.62);
vec3 o=mix(vec3(.0042,.0075,.0170),vec3(.0016,.0030,.0085),pow(max(d.z,0.),.5));
o+=(vec3(.092,.122,.200)*arm*(.20+1.55*pow(cl,1.7))*(.55+.90*cg)+vec3(.360,.262,.178)*bul*(.30+1.25*cl)*(.62+.76*cg)+vec3(.018,.026,.050)*far_)*(1.-.88*lane)+vec3(.052,.026,.015)*lane*arm*(.4+.6*bul);
for(int i=0;i<9;i++){vec3 h=h33(vec3(float(i),7.,3.));float L=(h.x-.40)*2.9,B=(h.y-.5)*.13;vec3 p=normalize(c0*cos(L)+c1*sin(L)+n*B);float r=length(d-p)/(.007+.012*h.z);if(r<3.)o+=mix(vec3(.120,.030,.052),vec3(.040,.070,.130),step(.72,fract(h.z*7.)))*exp(-r*r*1.3)*(.2+1.6*fbm(d*90.+float(i),4))*.62;}
float hz=max(d.z,0.);{vec3 b0=mix(vec3(.0042,.0075,.0170),vec3(.0016,.0030,.0085),pow(hz,.5));o=b0+(o-b0)*vec3(.72,.86,1.08)*mix(.10,.80,ss(.06,.62,hz));}o+=vec3(.008,.026,.024)*exp(-pow((hz-.10)/.12,2.))*(1.+.6*w)+vec3(.022,.034,.044)*exp(-hz*12.);return o;}`;
export class Sky {
  constructor(view, { size = 512, rot = 0, gain = .62, haze = .34, hazeC = [.30, .17, .34], strips = 8, code = null } = {}) { this.v = view; this.n = 0; this.strips = strips; this.size = size; this.t = new T.WebGLCubeRenderTarget(size, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, depthBuffer: false }); this.t.texture.generateMipmaps = false;
    this.m = pass((code || NEB + 'vec3 paint(vec3 d){return nebula(d);}') + 'uniform int face;uniform float uRo,uGa,uHa;uniform vec3 uHc;void main(){vec2 p=uv0*2.-1.;vec3 d=face==0?vec3(1.,-p.y,-p.x):face==1?vec3(-1.,-p.y,p.x):face==2?vec3(p.x,1.,p.y):face==3?vec3(p.x,-1.,-p.y):face==4?vec3(p.x,-p.y,1.):vec3(-p.x,-p.y,-1.);d=normalize(d);float c=cos(uRo),s=sin(uRo);o0=vec4(paint(vec3(d.x*c-d.y*s,d.x*s+d.y*c,d.z))*uGa+uHc*uHa*exp(-abs(d.z)*11.),1.);}', { face: u(0), uRo: u(rot), uGa: u(code ? 1 : gain), uHa: u(code ? 0 : haze), uHc: u(new T.Vector3(...hazeC)) }, { noise: 1 }); }
  get done() { return this.n >= 6 * this.strips; }
  /** one more strip; true when the sky is whole */
  step() { if (this.done) return true; const f = Math.floor(this.n / this.strips), s = this.n % this.strips, h = this.size / this.strips, t = this.t; this.m.uniforms.face.value = f; t.scissorTest = true; t.scissor.set(0, s * h, this.size, h); this.n++; const last = this.done; if (last) t.texture.generateMipmaps = true; this.v.r.setRenderTarget(t, f); this.v.blitFace(this.m, t, f); if (last) t.scissorTest = false; return last; }
  async all(wait) { while (!this.step()) if (wait) await wait(); return this.t.texture; }
}
