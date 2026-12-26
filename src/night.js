// The night over every place that is out of doors: the dark, the Milky Way, thousands of small stars, a moon where the light comes from, and the northern lights.
// The lights hang in sheets a hundred to three hundred kilometres up.  They are followed along every line of sight, sheet by sheet; that is far too much for one frame, so a slice of the sky is
// done in each, and what is seen is one finished sky passing slowly into the next.
import * as T from 'three';
import { Geo } from './lib.js';
import { G, mat, pass, u } from './gfx.js';
import { mesh } from './build.js';
import { Sky } from './sky.js';
const DARK = /* glsl */`vec3 dark(vec3 d){float h=max(d.z,0.);vec3 c=mix(vec3(.0150,.0235,.0400),vec3(.0024,.0046,.0125),pow(h,.45));c+=vec3(.012,.015,.020)*exp(-h*8.);
vec3 n=normalize(vec3(.70,-.34,.62));float w=fbm(d*2.6+5.,5)-.5,b=dot(d,n)+w*.10,cl=fbm(d*13.+3.,6),du=fbm(d*6.+vec3(9.,2.,7.)+w*2.2,7),band=exp(-pow(b/.23,2.)),core=exp(-pow(b/.10,2.)),lane=ss(.44,.70,du)*exp(-pow((b-.012)/.080,2.));
c+=(vec3(.0100,.0125,.0190)*band*(.25+1.1*cl)+vec3(.0200,.0175,.0160)*core*(.2+1.3*cl))*(1.-.62*lane)*ss(.0,.25,h);return c;}`;
/** how much of the light hangs over one spot of the earth (x to the east, y to the north, in hundreds of kilometres), and how tall it stands there.  w: how much of the ground one look takes in */
const VEIL = /* glsl */`uniform sampler2D uNz;uniform float tm,sd;
vec3 veil(vec2 p,float w,inout vec2 was){vec4 a=texture(uNz,p*.0190+vec2(tm*.00050+sd,.13)),b=texture(uNz,p*.055+vec2(.31,.70+sd-tm*.0009)),e=texture(uNz,p*.17+vec2(tm*.0021,.41+sd));float fo=(a.x-.5)*5.6+(b.y-.5)*1.9+(e.x-.5)*.42,v=p.y*.44+fo+.30*sin(p.x*.62+tm*.021+sd*40.),k=floor(v+.5),x=v-k;
vec4 c=texture(uNz,vec2(p.x*.034+k*.37+tm*.0011,k*.21+.05+sd));float on=ss(.41,.60,c.x),g=.050+.090*(1.-on),s=p.x*1.05+fo*.75;vec2 mv=was.x>-90.?abs(vec2(v,s)-was):vec2(w);was=vec2(v,s);float W=sqrt(g*g*.16+mv.x*mv.x*.42+w*w*.02);
float line=exp(-pow(x/W,2.))*(g*.4/W),soft=exp(-abs(x)*6.)*.045;float ry=textureLod(uNz,vec2(s*.62+k*.4,k*.13+tm*.0042),log2(max(max(mv.y,w)*170.,1.))).z,r2=textureLod(uNz,vec2(s*2.9-tm*.004,k*.29+.5+tm*.007),log2(max(max(mv.y,w)*800.,1.))).w;
float ray=mix(.14,2.0,pow(ss(.32,.70,ry*.50+r2*.50),1.35));return vec3((line*ray*1.5+soft)*(.03+on),mix(5.2,1.0,ss(.36,.70,ry*.6+c.y*.4)),.085*ss(.30,.75,r2)+.05*ss(.35,.7,1.-ry));}
vec3 lights(vec3 d){float z=max(d.z,.035);vec3 s=vec3(0.);const int N=56;float h0=1.,jt=ign(gl_FragCoord.xy)-.5;vec2 e=d.xy/z,was=vec2(-99.);float el=length(e);for(int i=0;i<N;i++){float t1=clamp((float(i)+1.+jt)/float(N),0.,1.),h1=1.+2.2*pow(t1,1.6),h=mix(h0,h1,.5),dh=h1-h0;h0=h1;vec3 v=veil(e*h,dh*el*.44,was);float a=max(h-1.-v.z,0.),lo=ss(0.,.075,a),f=lo*exp(-a*v.y);
s+=v.x*dh*(vec3(.200,.90,.27)*f+vec3(.02,.20,.27)*lo*exp(-a*v.y*.62)*.40+vec3(.34,.07,.46)*ss(.20,.85,a)*exp(-a*max(v.y*.42,.75))*.44+vec3(.66,.17,.42)*exp(-pow((a-.016)/.028,2.))*.34);}
return s*mix(1.,min(1./z,3.2),.55)*ss(.01,.24,d.z);}`;
export class Night {
  constructor(view, { size = 640, strips = 20 } = {}) {
    this.v = view; this.size = size; this.strips = strips; this.n = 0; this.t = 0; const o = { type: view.hdr ? T.HalfFloatType : T.UnsignedByteType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, generateMipmaps: false }; this.rt = [0, 1, 2].map(() => new T.WebGLRenderTarget(size, size, o));
    this.un = { uNz: G.uNz, tm: u(0), sd: u(.19) }; this.m = pass(VEIL + 'void main(){vec2 p=(uv0-.5)/.49;float r=dot(p,p);if(r>1.04){o0=vec4(0.);return;}vec3 d=normalize(vec3(2.*p,1.-r));o0=vec4(lights(d),1.);}', this.un);
    this.dark = new Sky(view, { size: 512, strips: 4, code: DARK + 'vec3 paint(vec3 d){return dark(d);}' });
    // what every dome shares: the finished sky, the one that follows, and how far the one has passed into the other
    this.see = { uSky: u(this.dark.t.texture), uA0: u(this.rt[0].texture), uA1: u(this.rt[1].texture), uAm: u(0) };
  }
  slice(rt, i, all) { const h = this.size / this.strips; rt.scissorTest = !all; if (!all) rt.scissor.set(0, i * h, this.size, h); this.v.blit(this.m, rt); this.v.r.setRenderTarget(null); }
  /** all of it, once, before anybody looks up */
  async ready(wait) { if (this.up) return this; await this.dark.all(wait); for (let k = 0; k < 2; k++) { this.un.tm.value = k * 1.1; for (let i = 0; i < this.strips; i++) { this.slice(this.rt[k], i); if (wait && i % 4 === 3) await wait(); } } this.at = 1.1; this.n = 0; this.up = 1; return this; }
  /** a slice more.  dt: seconds */
  tick(dt) {
    if (!this.up) return; this.t += dt; const [a, b, c] = this.rt; if (this.n === 0) { this.t0 = this.t; this.un.tm.value = this.at + (this.span || .4); }
    this.slice(c, this.n); this.n++; this.see.uAm.value = Math.min(1, this.n / this.strips); if (this.n >= this.strips) { this.span = Math.min(2, Math.max(.1, this.t - this.t0 + dt)); this.at = this.un.tm.value; this.n = 0; this.rt = [b, c, a]; this.see.uA0.value = b.texture; this.see.uA1.value = c.texture; this.see.uAm.value = 0; }
  }
  /** the same sky, for something flat and shiny to show: goes into a material as `uni`, `head` and `defs` */
  glass({ au = u(1), moon = null, turn = 0, k = u(1) } = {}) { return { uni: { ...this.see, uAk: au, uK: k, uMoon: u(moon ? new T.Vector4(...moon) : new T.Vector4(0, 0, -1, 0)), uTu: u(new T.Vector2(Math.cos(turn), Math.sin(turn))) }, defs: { NIGHT: 1 }, head: 'uniform samplerCube uSky;uniform sampler2D uA0,uA1;uniform float uAm,uAk,uK;uniform vec4 uMoon;uniform vec2 uTu;' + SKY + `vec3 night_(vec3 R,float ro){R.z=max(R.z,.004);vec3 e=vec3(R.x*uTu.x-R.y*uTu.y,R.x*uTu.y+R.y*uTu.x,R.z);float a=.6*ro*ro;vec3 c=textureLod(uSky,R,ro*6.).rgb+north(e)*uAk+stars_(R,max(uPx*1.2,a),1.)*ss(.14,.05,ro);if(uMoon.w>0.){float s2=uMoon.w*uMoon.w,w=s2+a*a;c+=vec3(1.,.97,.90)*4.6*s2/w*exp(-(1.-dot(normalize(R),uMoon.xyz))*2./w)+vec3(.55,.68,1.)*.03*exp(-(1.-dot(R,uMoon.xyz))*24.);}return c*uK;}
` }; }
  /** A sky for one place.  k: how bright; moon: [x, y, z, how big], where the light comes from; au: how strong the northern lights are; turn: how far round they hang */
  dome({ k = u(1), moon = null, au = u(1), turn = 0, stars = 1, sky = null, way = null } = {}) {
    const g = new Geo(); g.ico([0, 0, 0], 1, 4); const m = mesh(g, mat({ solo: 1, defs: { FLAT: 1, NOFOG: 1, ...(way ? { WAY: way.map(v => v.toFixed(4)).join() } : {}) }, depthWrite: false, uni: { ...this.see, ...(sky ? { uSky: u(sky) } : {}), uK: k, uAk: au, uMoon: u(moon ? new T.Vector4(...moon) : new T.Vector4(0, 0, -1, 0)), uTu: u(new T.Vector2(Math.cos(turn), Math.sin(turn))), uSt: u(stars) }, vhead: 'uniform vec3 uEye;', vert: 'p=p*300.+uEye;', head: 'uniform samplerCube uSky;uniform sampler2D uA0,uA1;uniform float uK,uAm,uAk,uSt;uniform vec4 uMoon;uniform vec2 uTu;' + SKY, surf: `vec3 d=normalize(vP-uEye),e=vec3(d.x*uTu.x-d.y*uTu.y,d.x*uTu.y+d.y*uTu.x,d.z);s.alb=vec3(0);vec3 c=texture(uSky,d).rgb,a=north(e)*uAk;c+=a+stars_(d,uPx,uSt)*(1.-.6*sat(dot(a,vec3(1.2))));
if(uMoon.w>0.){float r=length(cross(d,uMoon.xyz))/uMoon.w,f=step(0.,dot(d,uMoon.xyz));vec3 X=normalize(cross(vec3(0.,0.,1.),uMoon.xyz)),Y=cross(uMoon.xyz,X);vec2 q=vec2(dot(d,X),dot(d,Y))/uMoon.w;float e_=max(uPx/uMoon.w,.012),disc=ss(1.+e_,1.-e_,r)*f;float sea=ss(.42,.62,fbm(vec3(q*2.1+vec2(3.1,1.7),1.),4)*.8+.2*fbm(vec3(q*6.,4.),4));c=mix(c,vec3(1.,.97,.90)*mix(4.6,2.5,sea)*(.80+.20*sqrt(max(1.-r*r,0.)))*(.9+.2*fbm(vec3(q*9.,2.),4)),disc);c+=f*vec3(.55,.68,1.)*(exp(-max(r-1.,0.)*1.1)*.16+exp(-max(r-1.,0.)*.20)*.030)*(1.-disc);}
s.em=c*uK;` })); m.renderOrder = -30; m.userData.noShadow = 1; return m;
  }
}
/** the northern lights in some direction, and the stars.  px: how much of the sky one dot takes in */
export const SKY = /* glsl */`vec3 soft4(sampler2D t,vec2 q){vec2 n=vec2(textureSize(t,0)),x=q*n-.5,i=floor(x),f=x-i,f2=f*f,f3=f2*f,w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,w2=1.-w0-w1-w3,a=w0+w1,b=w2+w3;vec2 p0=(i-.5+w1/a)/n+0./n,p1=(i+1.5+w3/b)/n;return (textureLod(t,vec2(p0.x,p0.y),0.).rgb*a.x+textureLod(t,vec2(p1.x,p0.y),0.).rgb*b.x)*a.y+(textureLod(t,vec2(p0.x,p1.y),0.).rgb*a.x+textureLod(t,vec2(p1.x,p1.y),0.).rgb*b.x)*b.y;}
vec3 north(vec3 d){vec2 q=d.xy/(1.+max(d.z,0.))*.49+.5;return mix(soft4(uA0,q),soft4(uA1,q),uAm)*ss(-.03,.04,d.z);}
vec3 stars_(vec3 d,float px,float k){if(d.z<-.05)return vec3(0.);
#ifdef WAY
float bw=exp(-abs(dot(d,vec3(WAY)))/.13);const int LS=4;
#else
const float bw=0.;const int LS=3;
#endif
vec3 a=abs(d);float m=max(a.x,max(a.y,a.z)),f;vec3 q=d/m;vec2 p;if(a.x==m){p=q.yz;f=q.x>0.?1.:2.;}else if(a.y==m){p=q.xz;f=q.y>0.?3.:4.;}else{p=q.xy;f=q.z>0.?5.:6.;}float sq=1./(1.+dot(p,p));vec3 c=vec3(0.);
for(int l=0;l<LS;l++){float n=l==0?15.:l==1?44.:l==2?96.:190.;vec2 g=p*n,i=floor(g);vec3 h=h33(vec3(i,f+float(l)*7.));if(h.z>(l==0?.42:l==1?.30+.4*bw:l==2?.24+.66*bw:.90*bw))continue;vec2 o=(g-i-.12-.76*h.xy)/n;float r=length(o)*sqrt(sq),b=pow(fract(h.z*91.7),l==0?2.2:l==1?3.:2.),s=px*(l==0?mix(.80,1.30,b):.78),e=exp(-r*r/(s*s));
if(e>.004)c+=e*mix(vec3(1.,.80,.58),vec3(.62,.80,1.),fract(h.z*37.1))*(l==0?.17+3.4*b*b*b:l==1?.045+.50*b*b:l==2?.022+.12*b:.014+.050*b)*(1.+.35*sin(uT*(2.+5.*h.x)+h.y*50.)*ss(.7,.1,d.z));}
return c*k*ss(-.01,.16,d.z);}`;
