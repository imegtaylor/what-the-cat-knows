// The picture: what every shader shares, and what happens between the scene and the glass.
import * as T from 'three';
import { breath } from './lib.js';
T.ColorManagement.enabled = false;
export const u = v => ({ value: v }), arr = (n, f) => Array.from({ length: n }, (_, i) => f(i)), V3 = (...a) => new T.Vector3(...a), V4 = (...a) => new T.Vector4(...a);
export const COMMON = /* glsl */`
#define PI 3.14159265
#define sat(x) clamp(x,0.,1.)
float ss(float a,float b,float x){x=sat((x-a)/(b-a));return x*x*(3.-2.*x);}
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h12(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
/** slower noise, for things painted once while loading */
export const NOISE = /* glsl */`
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*f*(f*(f*6.-15.)+10.);vec4 a=vec4(h13(i),h13(i+vec3(1,0,0)),h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0))),b=vec4(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)));vec4 c=mix(a,b,f.z);vec2 d=mix(c.xy,c.zw,f.y);return mix(d.x,d.y,f.x);}
float fbm(vec3 p,int o){float a=.5,s=0.,w=0.;for(int i=0;i<o;i++){s+=a*vn(p);w+=a;a*=.56;p=p*2.03+vec3(17.1,3.7,9.2);}return s/w;}
vec2 vor(vec3 x){vec3 i=floor(x),f=fract(x);float a=9.,b=9.;for(int u=-1;u<=1;u++)for(int v=-1;v<=1;v++)for(int w=-1;w<=1;w++){vec3 g=vec3(u,v,w),r=g+h33(i+g)-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(vec2(a,b));}
`;
/** known everywhere: the hour, the eye, the light round her, up to three lamps, four sorts of light painted on things beforehand */
export const G = {
  uT: u(0), uNr: u(new T.Vector2(0, 0)), uEye: u(V3()), uPx: u(.001), uNz: u(null), uSH: u(arr(4, () => V3())), uKL: u(arr(3, () => V4(0, 0, 0, 1))), uKC: u(arr(3, () => V3())),
  uG: u(arr(4, () => V3(1, 1, 1))), uCs: u(arr(9, () => V4(0, 0, -9, 0))), uCk: u(V4(0, 0, 9, 0)), uCkC: u(V3()), uFogC: u(V3()), uFog: u(V4(0, 0, 0, 0)), uEnv: u(null), uEnvK: u(1), uEnvP: u(V4(0, 0, 0, 0)), uEnv0: u(V3(-1, -1, -1)), uEnv1: u(V3(1, 1, 1)), uKd: u(1)
};
export const LIGHT = /* glsl */`
vec3 lim(vec3 k){float m=max(max(k.r,k.g),k.b);return m>1.2?k*(1.2+1.5*(1.-exp((1.2-m)/1.5)))/m:k;}

uniform float uT,uPx,uEnvK,uKd;uniform vec2 uNr;uniform vec3 uEye,uSH[4],uKC[3],uG[4],uFogC,uEnv0,uEnv1,uCkC;uniform vec4 uKL[3],uCs[9],uFog,uEnvP,uCk;uniform sampler2D uNz;uniform samplerCube uEnv;
vec3 sh(vec3 n){return max(uSH[0]+uSH[1]*n.x+uSH[2]*n.y+uSH[3]*n.z,uSH[0]*.10);}
/** her soft shadow: nine balls that follow her body */
float under(vec3 P,vec3 N){float o=1.;if(distance(P,uCs[0].xyz)<1.4)for(int i=0;i<9;i++){vec4 b=uCs[i];vec3 d=b.xyz-P;float l2=dot(d,d),r2=b.w*b.w;if(r2<=0.||l2>r2*60.)continue;float l=sqrt(l2),c=dot(N,d)/l;o*=1.-sat(c*.8+.2)*sat(r2/l2)*.92;if(i>3&&i<8&&d.z<.050)o*=1.-.74*ss(.058,.030,length(d.xy))*ss(.050,.026,d.z);}return o;}
/** and the longer one that the brightest lamp throws */
float thrown(vec3 P,vec3 L,float dist){float o=1.;for(int i=0;i<9;i++){vec4 b=uCs[i];vec3 d=b.xyz-P;float t=dot(d,L);if(t<=0.||t>dist||b.w<=0.)continue;float q=length(d-L*t),k=b.w*.35+t*uCk.w;o*=1.-ss(b.w+k,b.w-k,q)*.80;}return o;}
vec3 envd(vec3 P,vec3 R,float ro){if(uEnvP.w>0.){vec3 a=(uEnv0-P)/R,b=(uEnv1-P)/R,m=max(a,b);float t=min(min(m.x,m.y),m.z);R=normalize(mix(R,P+R*t-uEnvP.xyz,.8));}return textureLod(uEnv,R,ro*(2.-ro)*6.).rgb*uEnvK;}
vec3 ebrdf(vec3 F,float r,float nv){vec4 q=r*vec4(-1,-.0275,-.572,.022)+vec4(1,.0425,1.04,-.04);float a=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y;vec2 b=vec2(-1.04,1.04)*a+q.zw;return F*b.x+b.y;}
vec3 fogged(vec3 c,vec3 P){float d=distance(P,uEye);float f=1.-exp(-max(0.,d-uFog.w)*uFog.x);f*=mix(1.,exp(-max(P.z-uFog.y,0.)*uFog.z),step(.0001,uFog.z));return mix(c,uFogC,sat(f));}
`;
const fsq = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))), fsc = new T.Camera(), fss = new T.Scene(); fsq.frustumCulled = false; fss.add(fsq);
export const pass = (fs, uni = {}, o = {}) => new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: uni, depthTest: false, depthWrite: false, vertexShader: 'out vec2 uv0;void main(){uv0=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'precision highp float;in vec2 uv0;layout(location=0) out vec4 o0;' + COMMON + (o.noise ? NOISE : '') + fs });
/** quick noise from the tile, under the names the film's surfaces use */
export const QUICK = /* glsl */`
float fbm(vec3 p,int o){p*=.125;return(texture(uNz,p.xy+p.z*vec2(.37,.61)).x+texture(uNz,p.yz*1.03+p.x*vec2(.53,.29)+.5).y)*.5*1.25-.125;}
float vn(vec3 p){p*=.0625;return(texture(uNz,p.xy+p.z*vec2(.37,.61)).z+texture(uNz,p.yz*1.03+p.x*vec2(.53,.29)+.5).z)*.8-.3;}
vec2 vor(vec3 x){vec3 i=floor(x),f=fract(x);float a=9.,b=9.;for(int u=-1;u<=1;u++)for(int v=-1;v<=1;v++)for(int w=-1;w<=1;w++){vec3 g=vec3(u,v,w),r=g+h33(i+g)-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(vec2(a,b));}
vec3 hsv(vec3 c,float s,float v){float l=dot(c,vec3(.2126,.7152,.0722));return max(mix(vec3(l),c,s),0.)*v;}
vec3 bump(vec3 N,vec3 P,float h,float k){vec3 dx=dFdx(P),dy=dFdy(P),a=cross(dy,N),b=cross(N,dx);float det=dot(dx,a);vec3 g=sign(det)*(dFdx(h)*a+dFdy(h)*b),q=max(abs(det),1e-12)*N-k*g;float l=dot(q,q);if(!(l>1e-30&&l<1e30))return N;return q*inversesqrt(l);}
struct S{vec3 P,N,V,G,alb,em,tr;float ro,me,ao,w,sp,sheen,coat;};
`;
/**
 * A surface.  `surf` fills in colour, roughness and so on; its light was worked out beforehand
 * (BAKE: kept at each corner, MAP: kept in pictures) or is the light round her (neither).
 */
export function mat(o_ = {}) {
  const { surf = '', post = '', head = '', vert = '', vhead = '', uni = {}, defs = {}, cast, fs, vs, ...o } = o_;
  const m = new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...G, ...uni }, defines: { ...defs, ...(o.transparent ? { NOFOG: 1 } : {}) }, side: T.DoubleSide, ...o,
    vertexShader: `in vec4 aux;centroid out vec3 vP,vN,vO;centroid out vec4 vA;
#ifdef BAKE
in vec4 aL,aT;centroid out vec3 vE;centroid out float vAO;uniform vec3 uG[4];
#endif
${vhead}
void main(){mat4 M=modelMatrix;
#ifdef USE_INSTANCING
M=M*instanceMatrix;
#endif
vec3 p=position,n=normal;vA=aux;vO=position;${vert}
vec4 w=M*vec4(p,1.);vP=w.xyz;vN=mat3(M)*n;
#ifdef BAKE
vec4 l=aL*aL;vE=(l.x*uG[0]+l.y*uG[1]+l.z*uG[2]+l.w*uG[3])*aT.rgb*2.;vAO=aT.a;
#endif
gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `precision highp float;precision highp int;precision highp sampler2D;centroid in vec3 vP,vN,vO;centroid in vec4 vA;layout(location=0) out vec4 o0;
#ifdef BAKE
centroid in vec3 vE;centroid in float vAO;
#endif
#ifdef MAP
uniform sampler2D uLA,uLB;uniform vec4 uLr;
#endif
${COMMON}${LIGHT}${QUICK}${head}
void main(){
#ifdef GIVE
if(uNr.x>0.&&ss(uNr.y*GIVE,uNr.x*GIVE,distance(vP,uEye))<ign(gl_FragCoord.xy))discard;
#endif
S s;s.P=vP;s.V=normalize(uEye-vP);s.G=normalize(vN);if(!gl_FrontFacing)s.G=-s.G;s.N=s.G;s.alb=vec3(.5);s.em=vec3(0);s.tr=vec3(0);s.ro=.6;s.me=0.;s.ao=1.;s.w=1.;s.sp=1.;s.sheen=0.;s.coat=0.;
${surf}
#ifdef FLAT
vec3 col=s.em;
#else
#ifdef MAP
vec2 lu=(vP.xy-uLr.xy)*uLr.zw;vec3 la=texture(uLA,lu).rgb,lb=texture(uLB,lu).rgb;la*=la;vec3 E=(la.r*uG[0]+la.g*uG[1]+la.b*uG[2]+lb.r*lb.r*uG[3])*vec3(lb.g*2.,2.*(1.5-lb.g-lb.b),lb.b*2.);float a0=1.;
#elif defined(BAKE)
vec3 E=max(vE,0.);float a0=sat(vAO);
#else
vec3 E=sh(s.N);float a0=1.;
#endif
#ifdef UNDER
float q_=under(vP,s.G);if(uCk.w>0.&&distance(vP,uCs[0].xyz)<1.9){vec3 L=uCk.xyz-vP;float dl=length(L);if(dl<4.5){L/=dl;float h_=thrown(vP,L,dl);E=max(E-uCkC*(1.-h_)*max(dot(s.G,L),0.)/(dl*dl+.05),E*.22);}}E*=q_;a0*=q_;
#endif
float nv0=max(dot(s.N,s.V),.03);vec3 F0=mix(vec3(.04*s.sp),s.alb,s.me),col=s.alb*(1.-s.me)*E*s.ao;if(s.tr.r>0.)col+=s.alb*s.tr*E;
float lum=dot(E,vec3(.3,.6,.1));
#ifndef BAKE
#ifndef MAP
for(int i=0;i<3;i++){vec3 L=uKL[i].xyz-vP;float d2=dot(L,L)+uKL[i].w*uKL[i].w;L=normalize(L);col+=s.alb*(1.-s.me)*uKC[i]*uKd/d2*sat(dot(s.N,L)*.8+.2)*s.ao;}
#endif
#endif
if(s.sp>0.)for(int i=0;i<3;i++){vec3 L=uKL[i].xyz-vP;float d2=dot(L,L)+uKL[i].w*uKL[i].w;L=normalize(L);float nl=dot(s.N,L);if(nl<=0.)continue;vec3 H=normalize(L+s.V);float r=min(1.,s.ro*s.ro+.3*uKL[i].w/sqrt(d2)),nh=max(dot(s.N,H),0.),q=nh*nh*(r*r-1.)+1.;col+=uKC[i]/d2*nl*min(r*r/(q*q),40.)*.25*(F0+(1.-F0)*pow(1.-max(dot(H,s.V),0.),5.))*s.ao*a0;}
float so=a0*s.ao*mix(1.,sat(lum*2.4),.55);if(s.sp>0.)col+=envd(vP,reflect(-s.V,s.N),s.ro)*ebrdf(F0,s.ro,nv0)*so;if(s.coat>0.)col+=s.coat*envd(vP,reflect(-s.V,s.N),.03)*(.04+.96*pow(1.-nv0,5.))*so;if(s.sheen>0.)col+=E*s.alb*s.sheen*pow(1.-nv0,3.);col+=s.em;
#endif
${post}
#ifndef NOFOG
col=fogged(col,vP);
#endif
o0=vec4(min(col,vec3(60.)),s.w);}` }); m.userData.o = o_; return m;
}
/** the same surface, reading light kept at its corners */
export const baked = (m, extra = {}) => { const k = 'b' + Object.keys(extra).join(); return m.userData[k] ||= mat({ ...m.userData.o, defs: { ...m.userData.o.defs, BAKE: 1, ...extra } }); };
const now = () => performance.now(), wait = t => new Promise(q => setTimeout(q, t)), BATCH = 12, FLY = 6;
const HF = { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, generateMipmaps: false };
export class View {
  constructor(canvas, { samples = 4 } = {}) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.KEEP }); r.autoClear = false; r.outputColorSpace = T.LinearSRGBColorSpace; r.toneMapping = T.NoToneMapping; r.info.autoReset = false; this.samples = samples; this.cam = new T.PerspectiveCamera(50, 1, .03, 400); this.cam.up.set(0, 0, 1); this.k = 1; this.hdr = !!(r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float'));
    G.uNz.value = this.noise(); this.make();
  }
  /** a small tile of soft noise, four sorts in one */
  noise() { const t = new T.WebGLRenderTarget(256, 256, { minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, depthBuffer: false }); this.blit(pass(`float pv(vec2 x,float n,float s){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);vec2 a=mod(i,n),b=mod(i+1.,n);return mix(mix(h13(vec3(a,s)),h13(vec3(b.x,a.y,s)),f.x),mix(h13(vec3(a.x,b.y,s)),h13(vec3(b,s)),f.x),f.y);}float pf(float n,float s){float a=.5,v=0.,w=0.;for(int i=0;i<5;i++){v+=a*pv(uv0*n,n,s+float(i));w+=a;a*=.55;n*=2.;}return v/w;}void main(){o0=vec4(pf(8.,1.),pf(8.,11.),pf(16.,21.),pf(32.,31.));}`), t); return t.texture; }
  make() {
    const s2 = 'uniform sampler2D tA;uniform vec2 px;', dep = 'uniform sampler2D tD;uniform vec2 nf,pt;float lz(vec2 q){float d=textureLod(tD,q,0.).r;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}', V2 = () => u(new T.Vector2());
    this.P = {
      // shade where things come close to each other, worked out from how far away everything is
      ao: pass(dep + `uniform vec2 px;uniform float R;vec3 vp(vec2 q){float z=lz(q);return vec3((q*2.-1.)*pt*z,z);}
void main(){vec3 p=vp(uv0);if(p.z>14.){o0=vec4(1.,p.z,0.,1.);return;}vec2 h=px*2.;vec3 a=vp(uv0+vec2(h.x,0.))-p,b=p-vp(uv0-vec2(h.x,0.)),c=vp(uv0+vec2(0.,h.y))-p,d=p-vp(uv0-vec2(0.,h.y)),dx=abs(a.z)<abs(b.z)?a:b,dy=abs(c.z)<abs(d.z)?c:d,n=normalize(cross(dx,dy));if(n.z>0.)n=-n;
float r=clamp(R/(p.z*pt.y*2.),.006,.11),ph=ign(gl_FragCoord.xy)*6.2832,s=0.,bi=.0035+.0022*p.z;for(int i=0;i<11;i++){float t=(float(i)+.5)/11.,an=ph+float(i)*2.39996;vec2 o=vec2(cos(an)*pt.y/pt.x,sin(an))*t*r;vec3 q=vp(uv0+o)-p;float dd=dot(q,q);s+=max(dot(q,n)-bi,0.)/(sqrt(dd)+.004)*sat(1.-dd/(R*R*1.7));}o0=vec4(1.-sat(s/11.*2.1),p.z,0.,1.);}`, { tD: u(null), nf: V2(), pt: V2(), px: V2(), R: u(.12) }),
      aob: pass(s2 + `void main(){vec2 c=textureLod(tA,uv0,0.).rg;float s=0.,w=0.;for(int i=-2;i<=1;i++)for(int j=-2;j<=1;j++){vec2 q=textureLod(tA,uv0+(vec2(i,j)+.5)*px,0.).rg;float k=1./(1.+abs(q.y-c.y)/(.02*c.y+.004)*3.);s+=q.x*k;w+=k;}o0=vec4(s/w,c.y,0.,1.);}`, { tA: u(null), px: V2() }),
      // and what a lens does to whatever is behind the thing you are looking at
      pre: pass(s2 + dep + `uniform float fo,Kf;void main(){float z=lz(uv0),c=clamp(Kf*(z-fo)/(z*fo),0.,.016)/.016;vec3 s=(textureLod(tA,uv0+px*vec2(-.5,-.5),0.).rgb+textureLod(tA,uv0+px*vec2(.5,-.5),0.).rgb+textureLod(tA,uv0+px*vec2(-.5,.5),0.).rgb+textureLod(tA,uv0+px*vec2(.5,.5),0.).rgb)*.25;o0=vec4(min(s,vec3(14.)),c);}`, { tA: u(null), px: V2(), tD: u(null), nf: V2(), pt: V2(), fo: u(1), Kf: u(0) }),
      gat: pass(s2 + `uniform float asp;void main(){vec4 m=textureLod(tA,uv0,0.);float big=0.;for(int i=0;i<6;i++){float a=float(i)*1.0472;big=max(big,textureLod(tA,uv0+vec2(cos(a)*asp,sin(a))*.008,0.).a);}big=max(big,m.a);if(big<.02){o0=vec4(m.rgb,0.);return;}float R=.016*big,W=.02+m.a,ph=ign(gl_FragCoord.xy)*.6;vec3 s=m.rgb*W;for(int i=0;i<26;i++){float t=sqrt((float(i)+.5)/26.),an=float(i)*2.39996+ph;vec4 q=textureLod(tA,uv0+vec2(cos(an)*asp,sin(an))*t*R,0.);float k=ss(t*big-.12,t*big+.06,q.a)*(.15+q.a);s+=q.rgb*k;W+=k;}o0=vec4(s/W,1.);}`, { tA: u(null), px: V2(), asp: u(1) }),
       down: pass(s2 + 'uniform float th;vec3 g(vec2 o){vec3 c=textureLod(tA,uv0+o*px,0.).rgb;if(th>0.){float l=max(max(c.r,c.g),c.b);c*=sat((l-th)/(1.2*th+.6));c=min(c,vec3(40.));}return c;}void main(){vec3 s=(g(vec2(-.5,-.5))+g(vec2(.5,-.5))+g(vec2(-.5,.5))+g(vec2(.5,.5)))*.125+g(vec2(0))*.125+(g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1)))*.03125+(g(vec2(0,-1))+g(vec2(0,1))+g(vec2(-1,0))+g(vec2(1,0)))*.0625;o0=vec4(s,1.);}', { tA: u(null), px: u(new T.Vector2()), th: u(0) }),
      up: pass(s2 + 'uniform sampler2D tB;uniform float k;vec3 g(vec2 o){return textureLod(tB,uv0+o*px,0.).rgb;}void main(){vec3 s=g(vec2(0))*4.+(g(vec2(-1,0))+g(vec2(1,0))+g(vec2(0,-1))+g(vec2(0,1)))*2.+g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1));o0=vec4(textureLod(tA,uv0,0.).rgb+s/16.*k,1.);}', { tA: u(null), tB: u(null), px: u(new T.Vector2()), k: u(1) }),
      fin: pass(dep + `uniform sampler2D tA,tB,uNz,tO,tF;uniform float kO,fo,Kf;uniform vec2 px;uniform float ex,kb,sa,gr,op,sd,vig,cat,hot;uniform vec3 wb,flash;
vec3 agx(vec3 c){c=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104)*c;c=sat((log2(max(c,1e-10))+12.47393)/16.5);vec3 a=c*c,b=a*a;c=15.5*b*a-40.14*b*c+31.96*b-6.868*a*c+.4298*a+.1191*c-.00232;c=pow(max(c,0.),vec3(1.26));float l=dot(c,vec3(.2126,.7152,.0722));c=l+(c-l)*1.22*sa;return mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116)*c;}
void main(){vec2 u=uv0,c=u-.5;float asp=px.y/px.x;vec2 q=asp>1.?c*vec2(asp,1.):c*vec2(1.,1./asp);float r2=dot(q,q);vec3 col;
if(op<.97){float r=(1.-op)*7.;vec3 s=vec3(0);for(int i=0;i<12;i++){float k=sqrt((float(i)+.5)/12.),an=float(i)*2.39996+6.28*ign(gl_FragCoord.xy);s+=min(textureLod(tA,u+k*r*2.*vec2(cos(an),sin(an))*px,0.).rgb,vec3(10.));}col=s/12.;}else if(cat>.01){vec2 d=c*r2*cat*.0065;col=vec3(textureLod(tA,u+d,0.).r,textureLod(tA,u,0.).g,textureLod(tA,u-d,0.).b);}else col=textureLod(tA,u,0.).rgb;
if(Kf>0.){float z=lz(u),k=ss(.05,.32,clamp(Kf*(z-fo)/(z*fo),0.,.016)/.016);if(k>0.)col=mix(col,textureLod(tF,u,0.).rgb,k);}if(kO>0.){float a=mix(1.,textureLod(tO,u,0.).r,kO*(1.-ss(.8,2.5,max(col.r,col.g))));col*=vec3(pow(a,.86),a,pow(a,1.10));}
col+=textureLod(tB,u,0.).rgb*kb;col*=wb*exp2(ex);col*=1.-vig*ss(.10,.80,r2);col=agx(col);
if(op<1.){float H=1./px.y,W=1./px.x,X=c.x*2.,o=op,f=(texture(uNz,vec2(u.x*W/H*1.9,.37)).z-.5)*.030+(texture(uNz,vec2(u.x*W/H*.45,.81)).x-.5)*.10,k=sat((o-.68)/.32),h=(o+2.5*k*k*(3.-2.*k))*1.05,y=1.-u.y,up=.53-h*.62*(1.-X*X/1.4884)-.06*X*X*(1.-o),lo=.53+h*.62*(1.-X*X/1.69)+.03*X*X*(1.-o),s=.024+.055*o,a=sat((y-up-f)/s)*sat((lo-y+f*.6)/s);col*=a*a*(3.-2.*a)*min(1.,o*3.);}
float n=h13(vec3(gl_FragCoord.xy,sd))+h13(vec3(gl_FragCoord.yx,sd+9.))-1.;float L=dot(sat(col),vec3(.3,.6,.1));col+=n*gr*.04*(.35+sqrt(L)*(1.-L)*1.6);col=mix(col,flash,hot);o0=vec4(sat(col)+(h12(gl_FragCoord.xy+sd)-.5)/255.,1.);}`, { tA: u(null), tB: u(null), tO: u(null), tF: u(null), tD: u(null), nf: V2(), pt: V2(), kO: u(0), fo: u(1), Kf: u(0), uNz: G.uNz, px: u(new T.Vector2()), ex: u(0), kb: u(1), sa: u(1), gr: u(.25), op: u(1), sd: u(0), vig: u(.4), cat: u(0), hot: u(0), flash: u(V3(1, 1, 1)), wb: u(V3(1, 1, 1)) }) };
  }
  size(w, h) {
    this.W = w; this.H = h; this.r.setPixelRatio(1); this.r.setSize(w, h, false); this.scale(this.k);
  }
  /** draw at a fraction of the screen's own sharpness when the phone gets warm */
  scale(k) { this.k = k; const q = this.small ? this.letters.tiny : null, w = this.w = q ? q[0] : Math.max(2, Math.round(this.W * k)), h = this.h = q ? q[1] : Math.max(2, Math.round(this.H * k)); if (this.rt) for (const q in this.rt) this.rt[q].dispose(); const R = (d, o = {}) => new T.WebGLRenderTarget(Math.max(2, Math.ceil(w / d)), Math.max(2, Math.ceil(h / d)), { ...HF, type: this.hdr ? T.HalfFloatType : T.UnsignedByteType, ...o }); this.rt = { main: R(1, { samples: this.samples, depthBuffer: true, ...(q || this.fx === 0 ? {} : { depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType) }) }) }; if (this.rt.main.depthTexture) { this.rt.main.depthTexture.minFilter = this.rt.main.depthTexture.magFilter = T.NearestFilter; for (const k of ['ao', 'aob']) this.rt[k] = R(2); this.rt.pre = R(2); this.rt.gat = R(2); } this.nb = 5; for (let i = 1; i <= this.nb; i++) { this.rt['d' + i] = R(2 ** (i + 1) / 2); if (i < this.nb) this.rt['u' + i] = R(2 ** (i + 1) / 2); } this.cam.aspect = q ? q[2] : w / h; }
  /** Have the graphics chip get everything in a scene ready a little at a time, while the page goes on.  Met all at once at the first drawing, it would stop the page for seconds */
  async warm(o, say = () => { }) { let a = 0, b = 0; await Promise.all([this.learn(o, f => { a = Math.max(a, f); return say((a + b) / 2); }), this.meet(o, f => { b = Math.max(b, f); return say((a + b) / 2); })]); }
  every(o, seen = () => true) { const l = []; for (const s of [].concat(o)) s.traverse(m => { if (m.material && seen(m)) l.push([m, s]); }); return l; }
  /** first the shaders.  The chip can take in several side by side if it is handed them all before it is asked to join any */
  async learn(o, say = () => { }) {
    const r = this.r, gl = r.getContext(), P = r.info.programs, side = r.extensions.has('KHR_parallel_shader_compile'), all = this.every(o), T0 = now(); let fly = [], join = [], t = T0, n = 0, size = BATCH;
    const go = () => { join.forEach(p => gl.linkProgram(p)); join = []; }, turn = async w => { await say(n / all.length); await (w ? wait(w) : breath()); t = now(); }, land = async k => { if (side) for (;;) { const a = now(); fly = fly.filter(p => !p.isReady()); if (now() - a > 60) size = Math.max(1, size >> 1); if (fly.length <= k || now() - T0 > 3e4) break; await turn(8); } else while (fly.length > k) { fly.shift().getUniforms(); if (now() - t > 40) await turn(0); } };
    for (const [m, s] of all) {
      const k = P.length; if (side) gl.linkProgram = p => join.push(p); try { r.compile(m, this.cam, s); } finally { if (side) delete gl.linkProgram; } n++; for (let i = k; i < P.length; i++) fly.push(P[i]);
      if (join.length >= size) { go(); await turn(0); await land(Math.min(FLY, size)); } else if (!side) await land(0); if (now() - t > 40) { go(); await turn(0); }
    }
    go(); await land(0);
  }
  /** and the things themselves: each drawn once where nobody sees, a few at a time, as soon as its shader is there */
  async meet(o, say = () => { }, to = null) {
    const r = this.r, gl = r.getContext(), c = this.cam, met = to ? new WeakSet() : this.met ||= new WeakSet(), out = m => { for (let q = m; q; q = q.parent) if (!q.visible) return true; return false; }, all = this.every(o, m => !met.has(m) && !out(m)), seen = new Set(), T0 = now(), set = m => [].concat(m.material).every(x => { const p = r.properties.get(x).currentProgram; return p && p.isReady(); }); let t = T0, n = 0, k = 0;
    for (const [m, s] of all) {
      while (!set(m) && now() - T0 < 3e4) { await say(n / all.length); await wait(8); t = now(); }
      const q = c.layers.mask; c.layers.set(30); m.layers.enable(30); r.setRenderTarget(to ? to() : this.rt.main); r.render(s, c); m.layers.disable(30); c.layers.mask = q; n++; met.add(m); if (!seen.has(m.material)) { seen.add(m.material); k++; }
      if (k > 2 || now() - t > 16) { const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); await say(n / all.length); for (let i = 0; i < 99; i++) { await wait(0); if (gl.getSyncParameter(f, gl.SYNC_STATUS) === gl.SIGNALED) break; } gl.deleteSync(f); t = now(); k = 0; }
    }
    await say(1);
  }
  /** the passes that finish a frame, got ready the same way */
  async passes() { await this.ready(Object.values(this.P)); this.draw(new T.Scene(), { ex: -9, lens: .1 }); }
  async ready(l) { const s = new T.Scene(); for (const m of l) s.add(new T.Mesh(fsq.geometry, m)); await this.learn(s); }
  /** the place all round one spot, for shiny things to see.  Drawn on the same sort of sheet as the screen's picture, so that nothing has to be got ready twice */
  round(k, sc) {
    const r = this.r, c = k.renderTarget, x = c.texture, a = x.mipmapsAutoUpdate, t = new T.WebGLRenderTarget(c.width, c.height, { ...HF, type: this.hdr ? T.HalfFloatType : T.UnsignedByteType, samples: this.samples, depthBuffer: true }), m = this.same ||= pass('uniform sampler2D tA;void main(){o0=texelFetch(tA,ivec2(gl_FragCoord.xy),0);}', { tA: u(null) }); if (k.coordinateSystem !== r.coordinateSystem) { k.coordinateSystem = r.coordinateSystem; k.updateCoordinateSystem(); } k.updateMatrixWorld(true);
    for (let i = 0; i < 6; i++) { r.setRenderTarget(t); r.setClearColor(0, 1); r.clear(true, true, false); r.render(sc, k.children[i]); x.mipmapsAutoUpdate = a && i === 5; m.uniforms.tA.value = t.texture; this.blitFace(m, c, i); } x.mipmapsAutoUpdate = a; r.setRenderTarget(null); t.dispose();
  }
  blit(m, to) { fsq.material = m; this.r.setRenderTarget(to); this.r.render(fss, fsc); }
  blitFace(m, to, f) { fsq.material = m; this.r.setRenderTarget(to, f); this.r.render(fss, fsc); }
  /** px on screen per metre at one metre */
  aim(cam = this.cam, h = this.h) { cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); G.uEye.value.setFromMatrixPosition(cam.matrixWorld); G.uPx.value = 2 * Math.tan(cam.fov * PI2) / h; }
  draw(scene, { ex = 0, bloom = 1, th = 1, sa = 1, open = 1, vig = .4, eyes = 0, wb = null, hot = 0, flash = null, grain = .25, crack = null, page = null, shade = .9, lens = 0, focus = 1.6 } = {}) {
    const small = !!(page && page.small); if (small !== !!this.small) { this.small = small; this.scale(this.k); } const { r, rt, P } = this; this.aim(); r.setRenderTarget(rt.main); crack ? r.setClearColor((this.ck ||= new T.Color()).setRGB(crack.x, crack.y, crack.z, T.LinearSRGBColorSpace), 1) : r.setClearColor(0, 1); r.clear(true, true, false); if (open > .002) r.render(scene, this.cam);
    const set = (m, o) => { for (const k in o) Array.isArray(o[k]) ? m.uniforms[k].value.set(...o[k]) : m.uniforms[k].value = o[k]; return m; }; let src = rt.main, w = this.w, h = this.h;
    for (let i = 1; i <= this.nb; i++) { this.blit(set(P.down, { tA: src.texture, px: [1 / src.width * (i > 1 ? 1 : 1), 1 / src.height], th: i === 1 ? th : 0 }), rt['d' + i]); src = rt['d' + i]; }
    for (let i = this.nb - 1; i >= 1; i--) { this.blit(set(P.up, { tA: rt['d' + i].texture, tB: src.texture, px: [1 / src.width, 1 / src.height], k: 1 }), rt['u' + i]); src = rt['u' + i]; }
    const D = rt.main.depthTexture, on = D && open > .5; if (on) { const c = this.cam, t = Math.tan(c.fov * PI2), O = { tD: D, nf: [c.near, c.far], pt: [t * c.aspect, t] }; set(P.fin, O); if (shade > 0) { this.blit(set(P.ao, { ...O, px: [1 / this.w, 1 / this.h] }), rt.ao); this.blit(set(P.aob, { tA: rt.ao.texture, px: [1 / rt.ao.width, 1 / rt.ao.height] }), rt.aob); } if (lens > 0) { this.blit(set(P.pre, { ...O, tA: rt.main.texture, px: [1 / this.w, 1 / this.h], fo: focus, Kf: lens }), rt.pre); this.blit(set(P.gat, { tA: rt.pre.texture, px: [1 / rt.pre.width, 1 / rt.pre.height], asp: 1 / c.aspect }), rt.gat); } }
    const f = P.fin; set(f, { kO: on ? shade : 0, Kf: on ? lens : 0, fo: focus, tO: on ? rt.aob.texture : null, tF: on ? rt.gat.texture : null, tA: rt.main.texture, tB: src.texture, px: small ? [1 / this.w, 1 / this.h] : [1 / this.W, 1 / this.H], ex, kb: .10 * bloom, sa, op: open, sd: (G.uT.value * 61.7) % 100, vig, cat: eyes, hot, gr: grain }); if (wb) f.uniforms.wb.value.set(...wb); else f.uniforms.wb.value.set(1, 1, 1); if (flash) f.uniforms.flash.value.set(...flash); this.blit(f, page ? this.letters.into(small) : null); if (page) this.letters.show(page, small, G.uT.value); r.info.reset();
  }
}
const PI2 = Math.PI / 360;
