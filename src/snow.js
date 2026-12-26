// Fallen snow: how it lies, how it sparkles, and what a paw leaves in it.
import * as T from 'three';
import { Geo } from './lib.js';
import { mat, u } from './gfx.js';
/** a surface that sparkles where a grain happens to face both the light and you.  ds: how far off */
export const GLINT = /* glsl */`float glints(vec3 P,vec3 V,vec3 L,vec3 N,float ds){float px=uPx*ds,g=0.;vec3 H=normalize(V+L);for(int i=0;i<2;i++){float c=exp2(floor(log2((i==0?.115:.040)/px)));vec3 q=P*c,k=floor(q),h=h33(k);vec2 o=(fract(q.xy)-.5-(h.xy-.5)*.7)/c;vec3 m=normalize((h33(k+7.)-.5)*1.9+N*.9);g+=exp(-dot(o,o)/(px*px*(i==0?.40:.62)))*pow(max(dot(m,H),0.),170.)*(i==0?5.:11.)*(.3+.7*h.z);}return g;}
`;
/** How snow lies when the wind has been over it: long low drifts, ripples across them, and a surface that sparkles where a grain happens to face both the light and you.  Heights in metres */
export const LIE = /* glsl */`float lie(vec2 p,float k){vec2 w=mat2(.86,.51,-.51,.86)*p;float a=texture(uNz,p*.052+.11).x,b=texture(uNz,w*vec2(.14,.40)+vec2(a*.30,.3)).x,c=texture(uNz,w*vec2(.62,1.7)+vec2(.7,b*.25)).x;return(a-.5)*.21+(b-.5)*.062+(c-.5)*.0125*k;}
vec2 slope(vec2 p,float ds){float e=.022+.006*ds,k=ss(14.,3.,ds),h=lie(p,k);return vec2(lie(p+vec2(e,0.),k)-h,lie(p+vec2(0.,e),k)-h)/e;}
` + GLINT;
/** The hole a foot makes.  kind 0: a cat, 1: the long hind foot of a rabbit, 2: its small front one, 3: a boot.  Heights in metres, below 0 inside; q along the foot and across it */
const PIT = /* glsl */`float smn(float a,float b,float k){float h=sat(.5+.5*(b-a)/k);return mix(b,a,h)-k*h*(1.-h);}
float hole(vec2 q){float w=texture(uNz,q*2.7+vKs.y*vec2(.37,.71)).x-.5,o;q+=.0045*vec2(w,texture(uNz,q*2.7+vKs.y*.53+.4).x-.5);if(vKs.x<.5){o=length((q-vec2(-.0035,0.))/vec2(.0265,.0235));vec2 t=vec2(q.x,abs(q.y));o=smn(o,min(length((t-vec2(.0265,.0068))/vec2(.0118,.0088)),length((t-vec2(.0165,.0195))/vec2(.0112,.0086))),.30);}else if(vKs.x<1.5)o=length((q-vec2(.0,0.))/vec2(.044-.10*abs(q.y),.0155));else if(vKs.x<2.5)o=length(q/vec2(.0165,.0130));else{float x=q.x/.0615,y=q.y/(mix(.0185,.0235,ss(-.4,.5,x))-.0052*exp(-pow((x+.18)/.26,2.)));o=pow(pow(abs(x),3.2)+pow(abs(y),3.2),.3125);}return o+w*.18;}
float pit(vec2 q){float o=hole(q),D=vKs.z,k=1.-.16*ss(.6,.0,o);if(vKs.x>2.5)k=1.-.15*ss(.25,.75,abs(fract(q.x*120.+.25*sin(q.y*160.))-.5)*2.)*ss(.95,.7,o);return-D*ss(vKs.x>2.5?1.12:1.20,vKs.x>2.5?.62:.16,o)*k+D*.10*exp(-pow((o-1.42)/.30,2.))+D*.10*(texture(uNz,q*9.+vKs.y).y-.5)*ss(1.9,1.2,o);}`;
/** Footprints: each a small patch laid on the snow, in which the hole is worked out in depth and the light that falls there is multiplied by what the hole does to it.
 *  L: where the light comes from; k: how strong it is next to the light from all round; most: how many are kept */
export class Prints {
  constructor(L, { most = 420, k = 4, size = 1 } = {}) {
    this.most = most; this.n = 0; this.size = size; const g = new Geo(), a = .085; g.grid(2, 2, (i, j) => [(j * 2 - 1) * a, (i * 2 - 1) * a, 0], { a: (i, j) => [(j * 2 - 1) * a, (i * 2 - 1) * a, 0, 0] }); const q = g.geo(), f = this.k = new T.InstancedBufferAttribute(new Float32Array(3 * most), 3); f.setUsage(T.DynamicDrawUsage); q.setAttribute('aK', f);
    const m = this.o = new T.InstancedMesh(q, mat({ solo: 1, defs: { FLAT: 1 }, uni: { uLd: this.L = u(new T.Vector3(...L).normalize()), uKa: this.ka = u(k) }, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.DstColorFactor, blendDst: T.ZeroFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vhead: 'in vec3 aK;flat out vec3 vKs,vX,vY,vZ;', vert: 'vKs=aK;vX=normalize(M[0].xyz);vY=normalize(M[1].xyz);vZ=normalize(M[2].xyz);', head: 'flat in vec3 vKs,vX,vY,vZ;uniform vec3 uLd;uniform float uKa;' + PIT,
      surf: `vec2 q=vA.xy;if(hole(q)>2.1&&dot(s.V,vZ)>.5)discard;vec3 v=-vec3(dot(s.V,vX),dot(s.V,vY),max(dot(s.V,vZ),.16)),l=vec3(dot(uLd,vX),dot(uLd,vY),max(dot(uLd,vZ),.05));float D=vKs.z,z=0.,dz=D*1.05/9.;vec2 st=v.xy/-v.z*dz,p=q;float h0=pit(p),h=h0;for(int i=0;i<9;i++){if(h>=z)break;z-=dz;p+=st;h=pit(p);}if(z<0.){float a=h-z,b=(z+dz)-pit(p-st);p-=st*sat(a/max(a+b,1e-5));h=pit(p);}
const float e=.0016;vec2 gr=vec2(pit(p+vec2(e,0.))-pit(p-vec2(e,0.)),pit(p+vec2(0.,e))-pit(p-vec2(0.,e)))/(2.*e);vec3 n=normalize(vec3(-gr*.85,1.));float sh=1.;for(int i=1;i<7;i++){float t=float(i)*D*.42;sh=min(sh,1.-sat((pit(p+l.xy*t)-h-l.z*t)/(D*.34)));}
float mo=moon_(vP,vZ,1.),dp=sat(-h/D),nl=max(l.z,0.),K=uKa*mo,flat_=1.+K*nl,ao=1.-.24*dp*ss(.0,.9,dp);vec3 f=(vec3(ao)*mix(vec3(1.),vec3(.90,.98,1.12),dp)+K*max(dot(n,l),0.)*mix(.30,1.,sh)+K*nl*.34*dp*vec3(.86,.97,1.16))/flat_;float w=ss(1.95,1.55,hole(q));s.em=mix(vec3(1.),f,max(w,step(.001,dp)*ss(2.6,2.1,hole(q))));s.w=0.;` }), most); m.count = 0; m.frustumCulled = false; m.renderOrder = 2; m.userData.noShadow = 1; m.userData.loose = 1;
  }
  /** at p, on a surface that looks along n, the foot turned by yaw.  up(x, y): how high the snow is */
  put(x, y, up, yaw, { kind = 0, deep = .015, size = 1 } = {}) {
    const k = this.n++ % this.most, e = .03, z = up(x, y), N = new T.Vector3(-(up(x + e, y) - z) / e, -(up(x, y + e) - z) / e, 1).normalize(), X = new T.Vector3(Math.cos(yaw), Math.sin(yaw), 0).addScaledVector(N, -(Math.cos(yaw) * N.x + Math.sin(yaw) * N.y)).normalize(), Y = new T.Vector3().crossVectors(N, X), s = this.size * size;
    this.o.setMatrixAt(k, new T.Matrix4().makeBasis(X, Y, N).scale(new T.Vector3(s, s, s)).setPosition(x + N.x * .002, y + N.y * .002, z + N.z * .002)); this.o.instanceMatrix.needsUpdate = true; this.k.setXYZ(k, kind, Math.random() * 40, deep); this.k.needsUpdate = true; this.o.count = Math.min(this.most, this.n);
  }
  clear(keep = 0) { this.n = keep; this.o.count = keep; }
}
