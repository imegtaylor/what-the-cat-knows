// The sky of the other place, painted a strip at a time while nobody is looking.
import * as T from 'three';
import { pass, u } from './gfx.js';
const NEB = /* glsl */`vec3 warp3(vec3 p,int o){return vec3(fbm(p,o),fbm(p+vec3(31.7,5.1,9.3),o),fbm(p+vec3(3.3,47.1,21.9),o))-.5;}
vec3 nebula(vec3 d){vec3 q=d*1.35,w=warp3(q*.75+4.,3),v=warp3(q*2.1+w*2.2,5),p=q+w*1.7+v*.42;float a=fbm(p*1.35,7),b=fbm(p*1.05+vec3(7.7,2.,4.),6),c=fbm(p*1.7+vec3(19.,3.,8.),7),k=fbm(p*1.55+vec3(1.,31.,6.)+v*1.1,7),fi=fbm(p*5.5+v*2.5,5);
vec3 o=vec3(.0016,.0040,.0170);o+=vec3(.006,.085,.34)*pow(ss(.36,.78,a),2.)*1.35;o+=vec3(.02,.30,.52)*pow(ss(.54,.84,a),2.6);o+=vec3(.085,.028,.26)*pow(ss(.40,.78,b),2.)*1.1;o+=vec3(.30,.060,.17)*pow(ss(.52,.82,c),2.2)*.62;o+=vec3(.72,.30,.10)*pow(ss(.62,.88,c),2.6)*.50;o*=.45+1.15*ss(.30,.72,fi);o*=mix(1.,.06,ss(.42,.64,k));
return o;}`;
export class Sky {
  constructor(view, { size = 512, rot = 0, gain = .62, haze = .34, hazeC = [.30, .17, .34], strips = 8 } = {}) { this.v = view; this.n = 0; this.strips = strips; this.size = size; this.t = new T.WebGLCubeRenderTarget(size, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, depthBuffer: false }); this.t.texture.generateMipmaps = false;
    this.m = pass(NEB + 'uniform int face;uniform float uRo,uGa,uHa;uniform vec3 uHc;void main(){vec2 p=uv0*2.-1.;vec3 d=face==0?vec3(1.,-p.y,-p.x):face==1?vec3(-1.,-p.y,p.x):face==2?vec3(p.x,1.,p.y):face==3?vec3(p.x,-1.,-p.y):face==4?vec3(p.x,-p.y,1.):vec3(-p.x,-p.y,-1.);d=normalize(d);float c=cos(uRo),s=sin(uRo);o0=vec4(nebula(vec3(d.x*c-d.y*s,d.x*s+d.y*c,d.z))*uGa+uHc*uHa*exp(-abs(d.z)*11.),1.);}', { face: u(0), uRo: u(rot), uGa: u(gain), uHa: u(haze), uHc: u(new T.Vector3(...hazeC)) }, { noise: 1 }); }
  get done() { return this.n >= 6 * this.strips; }
  /** one more strip; true when the sky is whole */
  step() { if (this.done) return true; const f = Math.floor(this.n / this.strips), s = this.n % this.strips, h = this.size / this.strips, t = this.t; this.m.uniforms.face.value = f; t.scissorTest = true; t.scissor.set(0, s * h, this.size, h); this.n++; const last = this.done; if (last) t.texture.generateMipmaps = true; this.v.r.setRenderTarget(t, f); this.v.blitFace(this.m, t, f); if (last) t.scissorTest = false; return last; }
  async all(wait) { while (!this.step()) if (wait) await wait(); return this.t.texture; }
}
