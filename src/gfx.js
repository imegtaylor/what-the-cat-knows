// The picture: what every shader shares, and what happens between the scene and the glass.
import * as T from 'three';
import { breath } from './lib.js';
T.ColorManagement.enabled = false;
/** a phone that did not get to the end of loading last time is asked for less this time (0: everything; 1, 2: less and less) */
export const EASY = typeof window === 'undefined' || !window.LOAD ? 0 : window.LOAD.easy | 0;
/** a phone or a tablet: held in the hand, and warm soon enough */
export const TOUCH = typeof matchMedia === 'function' && !matchMedia('(pointer:fine)').matches;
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
  uT: u(0), uHim: u(V4(0, 0, 0, 0)), uNr: u(new T.Vector2(0, 0)), uEye: u(V3()), uPx: u(.001), uNz: u(null), uSH: u(arr(4, () => V3())), uKL: u(arr(3, () => V4(0, 0, 0, 1))), uKC: u(arr(3, () => V3())),
  uG: u(arr(4, () => V3(1, 1, 1))), uCs: u(arr(9, () => V4(0, 0, -9, 0))), uCk: u(V4(0, 0, 9, 0)), uCkC: u(V3()), uFogC: u(V3()), uFog: u(V4(0, 0, 0, 0)), uEnv: u(null), uEnvK: u(1), uEnvP: u(V4(0, 0, 0, 0)), uEnv0: u(V3(-1, -1, -1)), uEnv1: u(V3(1, 1, 1)), uKd: u(1),
  // where each sort of painted light comes from (w: 0 nowhere in particular, 1 a point, 2 all along a pole, 3 a direction), the second lamp, fine relief for every sort of stuff, and the picture before this one for things that shine
  uGd: u(arr(5, () => V4(0, 0, 0, 0))), uFine: u(null), uJi: u(V4()), uSeen: u(null), uDeep: u(null), uPV: u(new T.Matrix4()), uSs: u(V4(0, 0, 0, 0)), uSh: u(arr(2, () => new T.Matrix4())), uShK: u(arr(2, () => V4(0, 0, 0, 0))), uShG: u(new T.Vector2(1, 0)), uSm0: u(null), uSm1: u(null),
  // the shade of whatever stands still, as the moon throws it, drawn once
  uMn: u(null), uMnM: u(new T.Matrix4()), uMnK: u(V4(0, 0, 0, 0)), uMnS: u(new T.Vector2(.030, .010)),
  // lamps followed all the way: where each one hangs (w: 1 a hearth, 2 a lamp under its shade, 3 the moon), how strong it is and how big, which way the hearth looks, and how far each one's light gets in every direction
  uDn: u(0), uDp: u(arr(4, () => V4(0, 0, 0, 0))), uDc: u(arr(4, () => V4(0, 0, 0, 0))), uDa: u(V3(0, -1, 0)), uDs: u(null),
  // pictures laid on things are drawn a little sharper than this frame can show, since several frames make up what is seen
  uLb: u(0)
};
/** where the four sorts of painted light come from in this place: [x, y, z, kind], kind 1 a point, 2 all along a pole, 3 a direction; the fifth is a second lamp of the first sort */
export const sources = (l = [], moon = null) => { G.uGd.value.forEach((v, i) => l[i] ? v.set(...l[i]) : v.set(0, 0, 0, 0)); G.uMn.value = moon && moon.map; if (moon) { G.uMnM.value.copy(moon.M); G.uMnK.value.copy(moon.K); } else G.uMnK.value.x = 0; G.uDn.value = 0; G.uMnS.value.set(.030, .010); };
export const LIGHT = /* glsl */`
vec3 lim(vec3 k){float m=max(max(k.r,k.g),k.b);return m>1.2?k*(1.2+1.5*(1.-exp((1.2-m)/1.5)))/m:k;}

uniform float uT,uPx,uEnvK,uKd;uniform vec2 uNr;uniform vec4 uHim;uniform vec3 uEye,uSH[4],uKC[3],uG[4],uFogC,uEnv0,uEnv1,uCkC;uniform vec4 uKL[3],uCs[9],uFog,uEnvP,uCk;uniform sampler2D uNz;uniform samplerCube uEnv;
vec3 sh(vec3 n){return max(uSH[0]+uSH[1]*n.x+uSH[2]*n.y+uSH[3]*n.z,uSH[0]*.10);}
/** her soft shadow: nine balls that follow her body */
float under(vec3 P,vec3 N){float o=1.;if(distance(P,uCs[0].xyz)<1.4)for(int i=0;i<9;i++){vec4 b=uCs[i];vec3 d=b.xyz-P;float l2=dot(d,d),r2=b.w*b.w;if(r2<=0.||l2>r2*60.)continue;float l=sqrt(l2),c=dot(N,d)/l;o*=1.-sat(c*.8+.2)*sat(r2/l2)*.92;if(i>3&&i<8&&d.z<.050)o*=1.-.74*ss(.058,.030,length(d.xy))*ss(.050,.026,d.z);}return o;}
/** and the longer one that the brightest lamp throws */
float thrown(vec3 P,vec3 L,float dist){float o=1.;for(int i=0;i<9;i++){vec4 b=uCs[i];vec3 d=b.xyz-P;float t=dot(d,L);if(t<=0.||t>dist||b.w<=0.)continue;float q=length(d-L*t),k=b.w*.35+t*uCk.w;o*=1.-ss(b.w+k,b.w-k,q)*.80;}return o;}
vec3 envd(vec3 P,vec3 R,float ro){if(uEnvP.w>0.){vec3 a=(uEnv0-P)/R,b=(uEnv1-P)/R,m=max(a,b);float t=min(min(m.x,m.y),m.z);R=normalize(mix(R,P+R*t-uEnvP.xyz,.8));}return textureLod(uEnv,R,ro*(2.-ro)*6.).rgb*uEnvK;}
vec3 ebrdf(vec3 F,float r,float nv){vec4 q=r*vec4(-1,-.0275,-.572,.022)+vec4(1,.0425,1.04,-.04);float a=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y;vec2 b=vec2(-1.04,1.04)*a+q.zw;return F*b.x+b.y;}
vec3 fogged(vec3 c,vec3 P){float d=distance(P,uEye);float f=1.-exp(-max(0.,d-uFog.w)*uFog.x);f*=mix(1.,exp(-max(P.z-uFog.y,0.)*uFog.z),step(.0001,uFog.z));return mix(c,uFogC,sat(f));}
`;
/** light that comes straight from a lamp, and what stands in its way.  `reach` reads how far each lamp's light gets in some direction, out of pictures drawn from where it hangs */
export const LAMPS = /* glsl */`
#ifndef BT
#define BT ${EASY || TOUCH ? 2 : 3}
#define HT ${EASY ? 3 : TOUCH ? 4 : 5}
#define MB ${EASY || TOUCH ? 3 : 5}
#define MH ${EASY ? 4 : TOUCH ? 5 : 7}
#endif
uniform int uDn;uniform vec4 uDp[4],uDc[4],uSs;uniform vec3 uDa;uniform vec2 uMnS;uniform highp sampler2DArray uDs;uniform highp sampler2D uMn;uniform mat4 uMnM;uniform vec4 uMnK;
float reach(int i,vec3 d){vec3 a=abs(d);float m;int f;vec2 q;if(a.x>=a.y&&a.x>=a.z){f=d.x>0.?0:1;m=a.x;q=d.yz;}else if(a.y>=a.z){f=d.y>0.?2:3;m=a.y;q=d.xz;}else{f=d.z>0.?4:5;m=a.z;q=d.xy;}return textureLod(uDs,vec3(q/m*.5+.5,float(i*6+f)),0.).r;}
/** whatever stands between here and the moon: a hard edge where the shade starts, a softer one further off.  o: what to say where nobody has looked */
float moon_(vec3 P,vec3 G,float o,float a){if(uMnK.x<=0.)return o;vec3 q=(uMnM*vec4(P+G*uMnK.w,1.)).xyz;vec2 c=abs(q.xy-.5);float e=max(c.x,c.y);if(e>.5)return o;float zb=0.,n=0.,hit=0.,z0=q.z-uMnK.w;for(int i=0;i<MB;i++){float r=sqrt((float(i)+.5)/float(MB)),t=a+float(i)*2.39996,z=textureLod(uMn,q.xy+vec2(cos(t),sin(t))*r*uMnS.x*2.5*uMnK.yz,0.).r;if(z<z0){zb+=z;n++;}}float s=1.;if(n>.5){float w=clamp((q.z-zb/n)*uMnS.x,uMnS.y,.13);for(int i=0;i<MH;i++){float r=sqrt((float(i)+.5)/float(MH)),t=a+float(i)*2.39996;hit+=step(textureLod(uMn,q.xy+vec2(cos(t),sin(t))*r*w*uMnK.yz,0.).r,z0);}s=1.-hit/float(MH)*uMnK.x;}return mix(o,s,ss(.5,.46,e));}
/** how much of lamp i can be seen from P: its edges are soft because it has a size */
float seen_(int i,vec3 P,vec3 G,vec3 L,float D,float R,float a){vec3 T=normalize(cross(abs(L.z)<.9?vec3(0.,0.,1.):vec3(1.,0.,0.),L)),B=cross(L,T),o=P+G*(.005+.004*D)-uDp[i].xyz;float d=length(o),gp=0.,n=0.,nl=max(dot(G,L),.12),tn=sqrt(1.-min(nl*nl,1.))/nl,S=min(R*1.6,.30*d),b0=.005+.003*D+.0018*D*tn,go=dot(G,o);
#define FACE(v) (dot(G,v)<-1e-4?min(go*length(v)/dot(G,v),d*1.3):d*1.3)
for(int k=0;k<BT;k++){float r=sqrt((float(k)+.5)/float(BT)),t=a+float(k)*2.39996;vec3 v=o+(T*cos(t)+B*sin(t))*r*S;float g=FACE(v)-reach(i,v);if(g>b0*.55){gp+=g;n++;}}if(n<.5)return 1.;gp/=n;float w=clamp(R*gp/max(d-gp,.05),.004,S*1.2),hit=0.;if(n>float(BT)-.5&&w<S*.5)return 0.;for(int k=0;k<HT;k++){float r=sqrt((float(k)+.5)/float(HT)),t=a+1.3+float(k)*2.39996;vec3 v=o+(T*cos(t)+B*sin(t))*r*w;hit+=ss(b0*.55,b0*1.7,FACE(v)-reach(i,v));}return 1.-hit/float(HT);}
/** what lamp i sends towards P before anything gets in the way; L points at it, D is how far it is, R how big */
vec3 sent(int i,vec3 P,out vec3 L,out float D,out float R){vec4 p=uDp[i];vec3 c=uDc[i].rgb;R=uDc[i].w;if(p.w>2.5){L=p.xyz;D=1e3;return c;}vec3 d=p.xyz-P;float d2=dot(d,d);D=sqrt(d2);L=d/max(D,1e-4);float k=1./(d2+(p.w<1.5?.17:R*R*.35)+1e-4);if(p.w<1.5)k*=max(-dot(L,uDa),0.);else{float w=-L.z;k*=.36+.64*(ss(.78,.88,w)+ss(.50,.62,-w));}return c*k;}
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
/** light painted beforehand, bent by the grain of the thing it falls on; his own shadow in it; and what a polished thing sees of the room, looked up in the picture before this one */
const SHINE = /* glsl */`
uniform highp sampler2DArray uFine;uniform sampler2D uSeen,uDeep,uSm0,uSm1;uniform mat4 uPV,uSh[2];uniform vec4 uGd[5],uShK[2];uniform vec2 uShG;uniform float uLb;
float lean(vec3 L,vec3 N,vec3 G,float a){return (max(dot(N,L),0.)+a)/(max(dot(G,L),0.)+a);}
float cast_(sampler2D m,mat4 M,vec4 k,vec3 P,vec3 G){if(k.x<=0.)return 1.;float near=distance(P,uCs[0].xyz)/max(uCs[0].w,.02);if(near>27.)return 1.;vec4 q=M*vec4(P+G*.008,1.);if(q.w<=0.)return 1.;vec2 c=q.xy/q.w;float e=max(abs(c.x),abs(c.y));if(e>1.)return 1.;c=c*.5+.5;float a=6.2832*fract(ign(gl_FragCoord.xy)+uSs.y),zb=0.,n=0.,hit=0.;for(int i=0;i<5;i++){float r=sqrt((float(i)+.5)/5.),t=a+float(i)*2.39996;float z=textureLod(m,c+vec2(cos(t),sin(t))*r*k.y,0.).r;if(z<q.w-.02){zb+=z;n++;}}if(n<.5)return 1.;zb/=n;float w=clamp((q.w-zb)/q.w*k.z,k.w,k.y);for(int i=0;i<8;i++){float r=sqrt((float(i)+.5)/8.),t=a+float(i)*2.39996;hit+=step(textureLod(m,c+vec2(cos(t),sin(t))*r*w,0.).r,q.w-.02);}return 1.-hit*.125*k.x*ss(1.,.86,e)*ss(27.,19.,near);}
float moon_(vec3 P,vec3 G,float o){return moon_(P,G,o,6.2832*fract(ign(gl_FragCoord.xy+3.)+uSs.y));}
vec3 painted(vec4 l,vec3 P,vec3 N,vec3 G){vec4 k=vec4(1.);if(uDn>0){k.x=lean(normalize(uGd[0].xyz-P),N,G,.70);k.y=lean(normalize(uGd[1].xyz-P),N,G,.70);vec3 d=uGd[2].xyz-P;d.z=clamp(d.z,-.9,.9)*.6;k.z=lean(normalize(d),N,G,.40);k.w=lean(normalize(uGd[3].xyz-P),N,G,.45);l*=k;return l.x*uG[0]+l.y*uG[1]+l.z*uG[2]+l.w*uG[3];}
if(uGd[0].w>0.){vec3 a=uGd[0].xyz-P,b=uGd[4].xyz-P;float A=dot(a,a)+.01,B=dot(b,b)+.01;k.x=lean(normalize(a/(A*sqrt(A))+b*uGd[4].w/(B*sqrt(B))),N,G,.22);}
if(uGd[1].w>0.)k.y=lean(normalize(uGd[1].xyz-P),N,G,.22);
if(uGd[2].w>0.){vec3 d=uGd[2].xyz-P;if(uGd[2].w>1.5)d.z=clamp(d.z,-.9,.9)*.6;k.z=lean(normalize(d),N,G,.55);}
if(uGd[3].w>0.)k.w=lean(uGd[3].w>2.5?uGd[3].xyz:normalize(uGd[3].xyz-P),N,G,.45)*moon_(P,G,1.);
int g0=int(uShG.x),g1=int(uShG.y);if(l[g0]>.004)k[g0]*=cast_(uSm0,uSh[0],uShK[0],P,G);if(l[g1]>.004)k[g1]*=cast_(uSm1,uSh[1],uShK[1],P,G);
l*=k;return l.x*uG[0]+l.y*uG[1]+l.z*uG[2]+l.w*uG[3];}
/** fine relief: stuff k at sc tiles a metre, st how deep, rv how much duller or shinier, av how much lighter or darker */
void fine(inout vec3 N,vec3 G,inout float ro,inout vec3 al,vec3 Q,float k,vec2 sc,float st,float rv,float av){vec3 a=abs(G),T=vec3(1.,0.,0.),B=vec3(0.,0.,1.);vec2 q=Q.xz;if(a.z>a.x&&a.z>a.y){q=Q.xy;B=vec3(0.,1.,0.);}else if(a.x>a.y){q=Q.yz;T=vec3(0.,1.,0.);}vec4 f=texture(uFine,vec3(q*sc,k),uLb);vec2 g=(f.xy*2.-1.)*st;vec3 d=T*g.x+B*g.y;N=normalize(N+d-G*dot(d,G));ro=clamp(ro+(f.z-.5)*rv,.03,1.);al*=1.+(f.w-.5)*av;}
#ifdef SSR
vec4 ssr(vec3 P,vec3 G,vec3 R,float ro){if(uSs.x<.5)return vec4(0.);const float L=3.4;vec4 a=uPV*vec4(P,1.),b=uPV*vec4(P+R*L,1.);float j=fract(ign(gl_FragCoord.xy+17.)+uSs.y),s0=0.;for(int i=0;i<${TOUCH ? 12 : 20};i++){float s=(float(i)+j)/${TOUCH ? 12 : 20}.;s=s*(.12+.88*s);vec4 q=mix(a,b,s);if(q.w<.04)break;vec2 u=q.xy/q.w*.5+.5;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)break;float z=textureLod(uDeep,u,0.).g,d=q.w-z,th=.06+abs(b.w-a.w)*(s-s0)*1.6+.02*q.w;if(d>0.&&d<th&&dot(uEye+(P+R*L*s-uEye)*(z/q.w)-P,G)>.006){float lo=s0,hi=s;for(int k=0;k<4;k++){float m=.5*(lo+hi);q=mix(a,b,m);u=q.xy/q.w*.5+.5;if(q.w-textureLod(uDeep,u,0.).g>0.)hi=m;else lo=m;}q=mix(a,b,hi);u=q.xy/q.w*.5+.5;vec2 e=min(u,1.-u);float t=hi*L,w=ss(0.,.06,e.x)*ss(0.,.05,e.y)*ss(1.,.72,hi);return vec4(min(textureLod(uSeen,u,log2(1.+t*ro*ro*1.5/(q.w*uPx*2.))).rgb,vec3(24.)),w);}s0=s;}return vec4(0.);}
#endif
`;
/**
 * A surface.  `surf` fills in colour, roughness and so on; its light was worked out beforehand
 * (BAKE: kept at each corner, MAP: kept in pictures) or is the light round her (neither).
 */
export function mat(o_ = {}) {
  const { surf = '', post = '', head = '', vert = '', vhead = '', uni = {}, defs = {}, cast, fs, vs, solo, ...o } = o_;
  const m = new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...G, ...uni }, defines: { ...defs, ...(o.transparent ? { NOFOG: 1 } : {}) }, side: T.DoubleSide, ...o, ...code({ surf, post, head, vert, vhead }) }); m.userData.o = o_; return m;
}
/** The two halves of the program for a surface.  kin: how many surfaces share it; then `surf` picks between them, by the number each corner carries (what stands still is one piece) or the one its material carries */
const code = ({ surf, post, head, vert, vhead, kin = 0 }) => ({
    vertexShader: `in vec4 aux;centroid out vec3 vP,vN,vO;centroid out vec4 vA;
${kin ? 'in float aM;uniform int uWho;flat out int vM;' : ''}
#ifdef BAKE
in vec4 aL,aT;centroid out vec4 vL,vT;
#endif
${vhead}
void main(){mat4 M=modelMatrix;
#ifdef USE_INSTANCING
M=M*instanceMatrix;
#endif
vec3 p=position,n=normal;vA=aux;vO=position;${kin ? 'vM=uWho+int(aM+.5);' : ''}${vert}
vec4 w=M*vec4(p,1.);vP=w.xyz;vN=mat3(M)*n;
#ifdef BAKE
vL=aL*aL;vT=aT;
#endif
gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `precision highp float;precision highp int;precision highp sampler2D;centroid in vec3 vP,vN,vO;centroid in vec4 vA;layout(location=0) out vec4 o0;
#ifdef BAKE
centroid in vec4 vL,vT;
#endif
#ifdef MAP
uniform sampler2D uLA,uLB;uniform vec4 uLr;
#endif

#ifdef NIGHT
#define ENV_(p,r,q) night_(r,q)
#else
#define ENV_(p,r,q) envd(p,r,q)
#endif
${kin ? 'flat in int vM;\n#define UN_ (u_>.5)\n#define GV_ gv_' : '#define UN_ true\n#define GV_ GIVE'}
${COMMON}${LIGHT}${QUICK}${LAMPS}${SHINE}
#if defined(BAKE)||defined(MAP)
#define QQ vP
#else
#define QQ vO
#endif
${head}
void main(){${kin ? 'float u_=0.;' : ''}
#ifdef GIVE
${kin && kin.give || ''}
if(uNr.x>0.&&GV_>0.&&ss(uNr.y*GV_,uNr.x*GV_,distance(vP,uEye))<fract(ign(gl_FragCoord.xy)+uSs.y))discard;
if(uHim.w>0.&&GV_>0.){vec3 a_=uHim.xyz-uEye,c_=vP-uEye;float t_=dot(c_,a_)/dot(a_,a_);if(t_>.02&&t_<.90){float r_=mix(.06,uHim.w,t_);if(ss(r_*.60,r_,length(c_-a_*t_))<fract(ign(gl_FragCoord.xy+3.7)+uSs.y))discard;}}
#endif
S s;s.P=vP;s.V=normalize(uEye-vP);s.G=normalize(vN);if(!gl_FrontFacing)s.G=-s.G;s.N=s.G;s.alb=vec3(.5);s.em=vec3(0);s.tr=vec3(0);s.ro=.6;s.me=0.;s.ao=1.;s.w=1.;s.sp=1.;s.sheen=0.;s.coat=0.;
${surf}
#ifdef FLAT
vec3 col=s.em;
#else
#ifdef MAP
vec2 lu=(vP.xy-uLr.xy)*uLr.zw;vec3 la=texture(uLA,lu).rgb,lb=texture(uLB,lu).rgb;vec3 E=painted(vec4(la*la,lb.r*lb.r),vP,s.N,s.G)*vec3(lb.g*2.,2.*(1.5-lb.g-lb.b),lb.b*2.);float a0=1.;
#elif defined(BAKE)
vec3 E=painted(max(vL,0.),vP,s.N,s.G)*max(vT.rgb,0.)*2.;float a0=sat(vT.a);
#else
vec3 E=sh(s.N);float a0=1.;
#endif
#ifdef UNDER
float q_=1.;if(UN_){q_=under(vP,s.G);{float A_=dot(s.alb,vec3(.3,.6,.1));q_=max(q_,((q_*(2.0404*A_-.3324)-4.7951*A_+.6417)*q_+2.7552*A_+.6903)*q_);}if(uDn<1&&uShK[0].x+uShK[1].x<=0.&&uCk.w>0.&&distance(vP,uCs[0].xyz)<1.9){vec3 L=uCk.xyz-vP;float dl=length(L);if(dl<4.5){L/=dl;float h_=thrown(vP,L,dl);E=max(E-uCkC*(1.-h_)*max(dot(s.G,L),0.)/(dl*dl+.05),E*.22);}}E*=q_;a0*=q_;}
#endif
float nv0=max(dot(s.N,s.V),.03);vec3 F0=mix(vec3(.04*s.sp),s.alb,s.me),Sd=vec3(0.);
if(uDn>0){float a_=6.2832*fract(ign(gl_FragCoord.xy+11.)+uSs.y),cu=
#ifdef UNDER
mix(1.,q_,.65);
#else
1.;
#endif
vec3 Ed=vec3(0.),Et=vec3(0.);for(int i=0;i<4;i++){if(i>=uDn)break;vec3 L;float D,R;vec3 c=sent(i,vP,L,D,R);float nl=dot(s.N,L),ng=dot(s.G,L);if(nl<=0.||ng<=-.04){if(s.tr.r>0.&&ng<-.05&&max(c.r,c.b)>.01){c*=uDp[i].w>2.5?moon_(vP,-s.G,0.,a_):seen_(i,vP,-s.G,L,D,R,a_);Et-=c*ng;}continue;}c*=nl*ss(-.04,.10,ng);float t_=.006+.035*max(E.g,Ed.g),m_=max(c.r,c.b);if(m_<t_)continue;c*=min(1.,(m_-t_)/t_);c*=uDp[i].w>2.5?moon_(vP,s.G,0.,a_+float(i)):seen_(i,vP,s.G,L,D,R,a_+float(i));if(max(c.r,c.b)<.001)continue;if(uShK[0].x>0.&&i==int(uShG.x))c*=cast_(uSm0,uSh[0],uShK[0],vP,s.G);if(uShK[1].x>0.&&i==int(uShG.y))c*=cast_(uSm1,uSh[1],uShK[1],vP,s.G);Ed+=c;

#ifdef SSR
if(i==0)c*=.22;
#endif
if(s.sp>0.){vec3 H=normalize(L+s.V);float r=min(1.,s.ro*s.ro+.3*(uDp[i].w<1.5?.34:R)/D),nh=max(dot(s.N,H),0.),q=nh*nh*(r*r-1.)+1.,g=.5/(mix(2.*nl*nv0,nl+nv0,r)+1e-3);Sd+=c*min(r*r/(q*q),60.)*g*(F0+(1.-F0)*pow(1.-max(dot(H,s.V),0.),5.));}}
Ed*=cu;E+=Ed;Sd*=mix(1.,s.ao,.6)*cu;E+=Et*s.tr/max(1.+s.tr,.001);}
vec3 col=s.alb*(1.-s.me)*E*s.ao+Sd;if(s.tr.r>0.)col+=s.alb*s.tr*E;
float lum=dot(E,vec3(.3,.6,.1));
#ifndef BAKE
#ifndef MAP
for(int i=uDn>0?2:0;i<3;i++){vec3 L=uKL[i].xyz-vP;float d2=dot(L,L)+uKL[i].w*uKL[i].w;L=normalize(L);col+=s.alb*(1.-s.me)*uKC[i]*uKd/d2*sat(dot(s.N,L)*.8+.2)*s.ao;}
#endif
#endif
if(s.sp>0.)for(int i=uDn>0?2:0;i<3;i++){vec3 L=uKL[i].xyz-vP;float d2=dot(L,L)+uKL[i].w*uKL[i].w;L=normalize(L);float nl=dot(s.N,L);if(nl<=0.)continue;vec3 H=normalize(L+s.V);float r=min(1.,s.ro*s.ro+.3*uKL[i].w/sqrt(d2)),nh=max(dot(s.N,H),0.),q=nh*nh*(r*r-1.)+1.;col+=uKC[i]/d2*nl*min(r*r/(q*q),40.)*.25*(F0+(1.-F0)*pow(1.-max(dot(H,s.V),0.),5.))*s.ao*a0;}
float so=a0*s.ao*mix(1.,sat(lum*2.4),.55);if(s.sp>0.){vec3 R_=reflect(-s.V,s.N);
#ifdef SSR
vec3 R1=R_+(h33(vec3(gl_FragCoord.xy,uSs.y*61.))-.5)*s.ro*s.ro*1.5;R1.z=max(R1.z,.02);R1=normalize(R1);vec4 sr=ssr(vP,s.G,R1,s.ro);col+=mix(ENV_(vP,R_,s.ro)*so,sr.rgb*SSR/(1.+.36*max(sr.r,max(sr.g,sr.b))),sr.a)*ebrdf(F0,s.ro,nv0);
#else
col+=envd(vP,R_,s.ro)*ebrdf(F0,s.ro,nv0)*so;
#endif
}if(s.coat>0.)col+=s.coat*envd(vP,reflect(-s.V,s.N),.03)*(.04+.96*pow(1.-nv0,5.))*so;if(s.sheen>0.)col+=E*s.alb*s.sheen*pow(1.-nv0,3.);col+=s.em;
#endif
${post}
#ifndef NOFOG
col=fogged(col,vP);
#endif
o0=vec4(min(col,vec3(60.)),s.w);}` });
/** what a piece of shader text declares at its top: [its name, the text] for each */
const tops = h => { const l = []; let d = 0, a = 0; for (let i = 0; i < h.length; i++) { const c = h[i]; if (c === '{') d++; else if (c === '}') d--; if (!d && (c === ';' || c === '}')) { const t = h.slice(a, i + 1).trim(); a = i + 1; if (t && t !== ';') { const n = /^(?:uniform\s+)?(?:(?:highp|mediump|lowp|const|flat|in|out)\s+)*\w+\s+(\w+)/.exec(t); l.push([n ? n[1] : t, t]); } } } return l; };
/**
 * Surfaces that differ in nothing but `surf` can share one program.  A phone is then asked to get a handful of programs ready, not a hundred,
 * and what stands still in a room can be drawn in one piece.  Call it before anything has been drawn.
 * solo: a surface that shows a picture of its own place keeps to itself.  Whoever shared its program would hold that picture too, and nothing can be drawn into a picture it holds
 */
export function families(root) {
  const F = new Map(), seen = new Set(); for (const r of [].concat(root)) r.traverse(q => { for (const m of [].concat(q.material || [])) { if (seen.has(m) || !m.userData.o || m.userData.kin || m.userData.o.solo) continue; seen.add(m); const { surf = '', head = '', uni, defs = {}, post = '', vert = '', vhead = '', cast, fs, vs, solo, ...rest } = m.userData.o, d = { ...m.defines }; if (/\bdiscard\b/.test(surf) || d.MAP || d.SSR) continue; delete d.KEEP; delete d.UNDER; if (d.GIVE) d.GIVE = 1; const k = JSON.stringify([Object.keys(d).sort(), post, vert, vhead, !!rest.transparent, rest.side ?? 2, rest.blending ?? 1]); (F.get(k) || F.set(k, []).get(k)).push(m); } });
  for (const l of F.values()) { const sets = []; for (const m of l) { const h = tops(m.userData.o.head || ''); let s = sets.find(s => s.l.length < 60 && h.every(([n, t]) => !s.h.has(n) || s.h.get(n) === t)); if (!s) sets.push(s = { h: new Map(), l: [] }); h.forEach(([n, t]) => s.h.set(n, t)); s.l.push(m); }
    for (const { h, l } of sets) { const kinds = [], id = m => { const o = m.userData.o, g = m.defines.GIVE || 0, t = `${m.defines.UNDER ? 'u_=1.;' : ''}${o.surf || ''}`, k = t + '|' + g; let i = kinds.findIndex(q => q.k === k); if (i < 0) i = kinds.push({ k, t, g }) - 1; return i; }, ids = l.map(id); if (kinds.length < 2 && l.length < 2) continue; const o = l[0].userData.o, U = {}; for (const m of l) for (const n in m.uniforms) U[n] ||= m.uniforms[n];
      const c = code({ surf: `switch(vM){\n${kinds.map((q, i) => `case ${i}:{\n${q.t}\n}break;`).join('\n')}\n}`, post: o.post || '', head: [...h.values()].join('\n'), vert: o.vert || '', vhead: o.vhead || '', kin: { give: l[0].defines.GIVE ? `float gv_=${kinds.map((q, i) => `vM==${i}?${q.g}:`).join('')}0.;` : '' } }), un = l.some(m => m.defines.UNDER);
      l.forEach((m, i) => { m.vertexShader = c.vertexShader; m.fragmentShader = c.fragmentShader; for (const n in U) m.uniforms[n] ||= U[n]; m.uniforms.uWho = u(ids[i]); delete m.defines.KEEP; if (m.defines.GIVE) m.defines.GIVE = 1; if (un) m.defines.UNDER = 1; m.userData.kin = c; m.needsUpdate = true; }); } }
}
/** Things that never move, drawn in one piece.  Their own shapes stay where they are, unseen, for him to bump into */
export function* fuse(list, name) {
  const by = new Map(); for (const o of list) { const k = [o.parent.uuid, o.material.vertexShader.length, o.material.fragmentShader, JSON.stringify(o.material.defines), !!o.userData.noShadow, Object.keys(o.geometry.attributes).sort()].join('|'); (by.get(k) || by.set(k, []).get(k)).push(o); }
  const out = []; for (const l of by.values()) { if (l.length < 2 || !l[0].material.userData.kin) continue; yield; const nv = l.reduce((a, o) => a + o.geometry.attributes.position.count, 0), ni = l.reduce((a, o) => a + o.geometry.index.count, 0), g = new T.BufferGeometry(), I = new Uint32Array(ni), W = new Uint8Array(nv), at = {}, U = {}; for (const n in l[0].geometry.attributes) { const a = l[0].geometry.attributes[n]; at[n] = new T.BufferAttribute(new a.array.constructor(nv * a.itemSize), a.itemSize, a.normalized); }
    let v = 0, i = 0; const P = new T.Vector3(), M = new T.Matrix3(); for (const o of l) { yield; o.updateMatrix(); const q = o.geometry, n = q.attributes.position.count, J = q.index.array, still = o.matrix.equals(ONE); for (const k in at) at[k].array.set(q.attributes[k].array.subarray(0, n * at[k].itemSize), v * at[k].itemSize); if (!still) { M.getNormalMatrix(o.matrix); const A = at.position.array, B = at.normal.array; for (let j = v; j < v + n; j++) { P.fromArray(A, 3 * j).applyMatrix4(o.matrix).toArray(A, 3 * j); P.fromArray(B, 3 * j).applyMatrix3(M).normalize().toArray(B, 3 * j); } } W.fill(o.material.uniforms.uWho.value, v, v + n); for (let j = 0; j < J.length; j++) I[i + j] = J[j] + v; v += n; i += J.length; for (const k in o.material.uniforms) U[k] ||= o.material.uniforms[k]; }
    for (const k in at) g.setAttribute(k, at[k]); g.setAttribute('aM', new T.BufferAttribute(W, 1)); yield; const Q = at.position.array, nt = ni / 3, C = new Uint16Array(nt), N = new Uint32Array(4097), cell = j => { const f = c => (Q[3 * I[3 * j] + c] + Q[3 * I[3 * j + 1] + c] + Q[3 * I[3 * j + 2] + c]) / (3 * BLOCK) + 8 & 15; return f(0) << 8 | f(1) << 4 | f(2); }; for (let j = 0; j < nt; j++) N[(C[j] = cell(j)) + 1]++; for (let c = 0; c < 4096; c++) N[c + 1] += N[c]; const J_ = new Uint32Array(ni), E = N.slice(); for (let j = 0; j < nt; j++) { const d = 3 * E[C[j]]++; J_[d] = I[3 * j]; J_[d + 1] = I[3 * j + 1]; J_[d + 2] = I[3 * j + 2]; } yield; g.setIndex(new T.BufferAttribute(J_, 1)); const m0 = l[0].material, m = new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...U, uWho: u(0) }, defines: { ...m0.defines }, side: m0.side, vertexShader: m0.vertexShader, fragmentShader: m0.fragmentShader }); m.userData.o = m0.userData.o; m.userData.kin = m0.userData.kin;
    for (let c = 0; c < 4096; c++) { const n = N[c + 1] - N[c]; if (!n) continue; const G_ = new T.BufferGeometry(); for (const k in g.attributes) G_.setAttribute(k, g.attributes[k]); G_.setIndex(g.index); G_.setDrawRange(3 * N[c], 3 * n); const b = new T.Box3(); for (let j = 3 * N[c]; j < 3 * N[c + 1]; j++) b.expandByPoint(P.fromArray(Q, 3 * J_[j])); G_.boundingBox = b; G_.boundingSphere = b.getBoundingSphere(new T.Sphere()); const o = new T.Mesh(G_, m); o.userData.n = name; o.userData.one = l.length; o.userData.noShadow = l[0].userData.noShadow; o.renderOrder = l[0].renderOrder; l[0].parent.add(o); out.push(o); }
    for (const q of l) { q.layers.mask = 0; q.userData.part = 1; q.userData.noShadow = 1; for (const k of ['aL', 'aT']) q.geometry.deleteAttribute(k); } }
  return out;
}
const ONE = new T.Matrix4(), BLOCK = 1.5;
const fl = v => Number.isInteger(v) ? v + '.' : String(v);
/** a line for `surf`: grain k (0 brushed paint, 1 plaster, 2 linen, 3 wood, 4 stone, 5 metal, 6 paper, 7 wool), sc times to the metre, so deep, so uneven in shine and in colour */
export const grain = (k, sc, st, rv = .1, av = .1) => `fine(s.N,s.G,s.ro,s.alb,QQ,${fl(k)},vec2(${[].concat(sc).map(fl).join()}),${fl(st)},${fl(rv)},${fl(av)});`;
/** the same surface, reading light kept at its corners */
export const baked = (m, extra = {}) => { const k = 'b' + Object.keys(extra).join(); return m.userData[k] ||= mat({ ...m.userData.o, defs: { ...m.userData.o.defs, BAKE: 1, ...extra } }); };
const now = () => performance.now(), wait = t => new Promise(q => setTimeout(q, t)), BATCH = 12, FLY = 6, PATIENCE = 9000;
/** how far the bit of him at P has come since the last frame: nine balls that follow his body say so */
const MOVED = `/** how far, in uv, as a lock of hair wrote it down */
vec2 told(float a,vec2 px){uint h=(packHalf2x16(vec2(a,0.))&0x7fffu)-1024u;vec2 s=vec2(float(h&127u),float(h>>7))/63.-1.;return sign(s)*s*s*16.*px;}
vec3 moved(vec3 P){vec3 v=vec3(0.);if(uCs[0].w<=0.||distance(P,uCs[0].xyz)>uCs[0].w*8.5)return v;float W=0.;for(int i=0;i<9;i++){if(uCs[i].w<=0.||uCp[i].w<=0.)continue;vec3 d=P-uCs[i].xyz;float q=dot(d,d),w=1./(q*q+1e-7);v+=(uCs[i].xyz-uCp[i].xyz)*w;W+=w;}return W>0.?v/W:vec3(0.);}`;
const HF = { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, generateMipmaps: false };
export class View {
  constructor(canvas, { samples = 0 } = {}) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.KEEP }); r.autoClear = false; r.outputColorSpace = T.LinearSRGBColorSpace; r.toneMapping = T.NoToneMapping; r.info.autoReset = false; this.samples = samples; this.cam = new T.PerspectiveCamera(50, 1, .03, 400); this.cam.up.set(0, 0, 1); this.k = 1; this.fx = 2; this.hdr = !!(r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float'));
    G.uNz.value = this.noise(); this.make();
  }
  /** a small tile of soft noise, four sorts in one */
  noise() { const t = new T.WebGLRenderTarget(256, 256, { type: this.hdr ? T.HalfFloatType : T.UnsignedByteType, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, depthBuffer: false }); this.blit(pass(`float pv(vec2 x,float n,float s){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);vec2 a=mod(i,n),b=mod(i+1.,n);return mix(mix(h13(vec3(a,s)),h13(vec3(b.x,a.y,s)),f.x),mix(h13(vec3(a.x,b.y,s)),h13(vec3(b,s)),f.x),f.y);}float pf(float n,float s){float a=.5,v=0.,w=0.;for(int i=0;i<5;i++){v+=a*pv(uv0*n,n,s+float(i));w+=a;a*=.55;n*=2.;}return v/w;}void main(){o0=vec4(pf(8.,1.),pf(8.,11.),pf(16.,21.),pf(32.,31.));}`), t); return t.texture; }
  make() {
    const s2 = 'uniform sampler2D tA;uniform vec2 px;', dep = 'uniform sampler2D tD;uniform vec2 nf,pt;float lz(vec2 q){float d=textureLod(tD,q,0.).r;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}', V2 = () => u(new T.Vector2());
    this.P = {
      // the same picture on another sheet
      cpy: pass('uniform sampler2D tA;void main(){o0=texture(tA,uv0);}', { tA: u(null) }),
      // shade where things come close to each other, worked out from how far away everything is
      ao: pass(dep + `uniform vec2 px;uniform float R,fr;uniform vec4 kv[3],wr;uniform vec3 eye,wd,wn;uniform mat3 cB;
/** wr: the window, x from, x to, z from, z to; wd: which way the light falls; wn: which wall it is in (y), how many panes across and up */
float beam(vec3 r,float D){vec2 o=vec2(eye.x,eye.z)-wd.xz/wd.y*(eye.y-wn.x),v=r.xz-wd.xz/wd.y*r.y;v=mix(v,vec2(1e-4),lessThan(abs(v),vec2(1e-4)));vec2 i=1./v,a=(wr.xz-o)*i,b=(wr.yw-o)*i;float t0=max(max(min(a.x,b.x),min(a.y,b.y)),0.),t1=min(min(max(a.x,b.x),max(a.y,b.y)),D);if(r.y>0.)t1=min(t1,(wn.x-eye.y)/r.y);if(t1<=t0)return 0.;float s=0.,j=fract(ign(gl_FragCoord.xy+31.)+fr);for(int k=0;k<8;k++){float t=mix(t0,t1,(float(k)+j)/8.);vec2 q=(o+v*t-wr.xz)/(wr.yw-wr.xz),f=abs(fract(q*wn.yz)-.5);float far=(wn.x-eye.y-r.y*t);s+=ss(.5,.40+.03*min(far,2.),max(f.x,f.y))*exp(-far*.42);}return s/8.*(t1-t0)*(.62+.55*pow(max(dot(r,-wd),0.),3.));}
vec3 vp(vec2 q){float z=lz(q);return vec3((q*2.-1.)*pt*z,z);}
void main(){vec3 p=vp(uv0);float sh=0.;if(wn.y>0.){vec3 r=cB*vec3(p.xy/p.z,1.);float l=length(r);sh=beam(r/l,p.z*l);}if(p.z>14.){o0=vec4(1.,p.z,1.,sh);return;}vec2 h=px*2.;vec3 a=vp(uv0+vec2(h.x,0.))-p,b=p-vp(uv0-vec2(h.x,0.)),c=vp(uv0+vec2(0.,h.y))-p,d=p-vp(uv0-vec2(0.,h.y)),dx=abs(a.z)<abs(b.z)?a:b,dy=abs(c.z)<abs(d.z)?c:d,n=normalize(cross(dx,dy));if(n.z>0.)n=-n;
float r=clamp(R/(p.z*pt.y*2.),.006,.11),ph=(ign(gl_FragCoord.xy)+fr)*6.2832,s=0.,bi=.0035+.0022*p.z;for(int i=0;i<11;i++){float t=(float(i)+.5)/11.,an=ph+float(i)*2.39996;vec2 o=vec2(cos(an)*pt.y/pt.x,sin(an))*t*r;vec3 q=vp(uv0+o)-p;float dd=dot(q,q);s+=max(dot(q,n)-bi,0.)/(sqrt(dd)+.004)*sat(1.-dd/(R*R*1.7));}
float c_=1.;vec3 L=vec3(0);float w=0.;for(int i=0;i<3;i++){vec3 d=kv[i].xyz-p;float q=kv[i].w/(dot(d,d)+.02);if(q>w){w=q;L=normalize(d);}}if(w>0.&&dot(n,L)>.02&&p.z<5.){float T=.035+.045*p.z,j=fract(ign(gl_FragCoord.xy+7.)+fr);for(int i=0;i<9;i++){float t=(float(i)+j)/9.;vec3 q=p+n*.0035+L*T*t*t;vec2 u=(q.xy/(q.z*pt))*.5+.5;float z=lz(u),d=q.z-z;if(d>.0025+.0015*p.z&&d<.05+.02*p.z){c_=ss(.5,1.,t);break;}}}
o0=vec4(1.-sat(s/11.*2.1),p.z,c_,sh);}`, { tD: u(null), nf: V2(), pt: V2(), px: V2(), R: u(.12), fr: u(0), kv: u(arr(3, () => V4())), wr: u(V4()), eye: u(V3()), wd: u(V3(0, -1, 0)), wn: u(V3()), cB: u(new T.Matrix3()) }),
      aob: pass(s2 + `uniform sampler2D tP;uniform mat4 iV,pV;uniform vec2 pt;uniform float al;void main(){vec4 c=textureLod(tA,uv0,0.);vec3 s=vec3(0.);float w=0.;for(int i=-2;i<=1;i++)for(int j=-2;j<=1;j++){vec4 q=textureLod(tA,uv0+(vec2(i,j)+.5)*px,0.);float k=1./(1.+abs(q.y-c.y)/(.02*c.y+.004)*3.);s+=q.xzw*k;w+=k;}s/=w;if(al<1.){vec4 p=iV*vec4((uv0*2.-1.)*pt*c.y,-c.y,1.),q=pV*p;vec2 h=q.xy/q.w*.5+.5;if(h.x>0.&&h.y>0.&&h.x<1.&&h.y<1.){vec4 o=textureLod(tP,h,0.);float k=1.-sat(abs(o.y-q.w)/(.03*q.w+.01));s=mix(s,mix(s,clamp(o.xzw,s-.22,s+.22),1.-al),k);}}o0=vec4(s.x,c.y,s.y,s.z);}`, { tA: u(null), px: V2(), tP: u(null), iV: u(new T.Matrix4()), pV: u(new T.Matrix4()), pt: V2(), al: u(1) }),
      // the shade, the light that hangs in the air and how far out of focus each thing is, laid on before the frames are put together, so that all of it comes out equally smooth
      mix: pass(dep + `uniform sampler2D tA,tO;uniform vec2 po;uniform float kO,kC,fo,Kf;uniform vec3 wc,eye;uniform mat3 cB;uniform vec4 gP[6];uniform vec3 gC[6];
vec3 glow(vec3 rd,float D){vec3 s=vec3(0.);for(int i=0;i<6;i++){if(gP[i].w<=0.)continue;vec3 q=eye-gP[i].xyz;float b=dot(rd,q),c=dot(q,q)+gP[i].w*gP[i].w,k=inversesqrt(max(c-b*b,1e-4));s+=gC[i]*k*(atan((D+b)*k)-atan(b*k));}return s;}
void main(){vec4 t_=texelFetch(tA,ivec2(gl_FragCoord.xy),0);vec3 col=max(t_.rgb,0.);float z=lz(uv0),k=0.;if(kO>0.){vec2 h=uv0/po-.5,f=fract(h);ivec2 b=ivec2(floor(h)),m=textureSize(tO,0)-1;vec4 s=vec4(0.);float w=0.;for(int i=0;i<4;i++){ivec2 o=ivec2(i&1,i>>1);vec4 q=texelFetch(tO,clamp(b+o,ivec2(0),m),0);vec2 g=mix(1.-f,f,vec2(o));float v=(g.x*g.y+.01)/(1.+abs(q.y-z)/(.015*z+.003)*4.);s+=q*v;w+=v;}s/=w;
float br=1.-ss(.8,2.5,max(col.r,col.g)),a=mix(1.,s.x,kO*br);col*=vec3(pow(a,.86),a,pow(a,1.10));col*=1.-(1.-s.z)*kC*br;vec3 r=cB*vec3((uv0*2.-1.)*pt,1.);float l=length(r);col+=glow(r/l,z*l)+wc*s.w;}
if(Kf>0.)k=ss(.05,.32,clamp(Kf*(z-fo)/(z*fo),0.,.016)/.016);o0=vec4(min(col,vec3(60.)),k+(t_.a<-1e-6?2.:0.));}`, { tA: u(null), tO: u(null), tD: u(null), nf: V2(), pt: V2(), po: V2(), kO: u(0), kC: u(0), fo: u(1), Kf: u(0), wc: u(V3()), eye: u(V3()), cB: u(new T.Matrix3()), gP: u(arr(6, () => V4())), gC: u(arr(6, () => V3())) }),
      // Each frame is drawn smaller than the screen and looks a hair's breadth aside from the last.  Here they are put together into one picture as sharp as the screen itself: every point of it takes most from whichever frame looked straight at it.  Whatever moved is looked up where it was
      taa: pass(`uniform sampler2D tC,tH,tM;uniform highp sampler2D tD;uniform mat4 iV,pV;uniform vec2 px,pX,jit;uniform float al,cs,kw;uniform vec4 uCs[9],uCp[9];
vec3 enc(vec3 c){c=max(c,0.);c/=1.+max(c.r,max(c.g,c.b));return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}
vec3 dec(vec3 y){vec3 c=max(vec3(y.x+y.y-y.z,y.x+y.z,y.x-y.y-y.z),0.);return c/max(1.-max(c.r,max(c.g,c.b)),.012);}
${MOVED}
vec3 old(vec2 u){vec2 p=u/pX,c=floor(p-.5)+.5,f=p-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,a=(c-1.)*pX,b=(c+w2/w)*pX,d=(c+2.)*pX;vec4 r=vec4(textureLod(tH,vec2(b.x,a.y),0.).rgb,1.)*w.x*w0.y+vec4(textureLod(tH,vec2(a.x,b.y),0.).rgb,1.)*w0.x*w.y+vec4(textureLod(tH,b,0.).rgb,1.)*w.x*w.y+vec4(textureLod(tH,vec2(d.x,b.y),0.).rgb,1.)*w3.x*w.y+vec4(textureLod(tH,vec2(b.x,d.y),0.).rgb,1.)*w.x*w3.y;return max(r.rgb/r.a,0.);}
void main(){ivec2 S=textureSize(tC,0)-1;vec2 x=(uv0+jit)/px,c=floor(x),at=c+.5;ivec2 C=ivec2(c);vec3 m=vec3(0.),s=m,cu=m;float W=0.,wc=0.,k0=1.,k1=0.,K=0.,dz=2.,own=0.;
for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){ivec2 t=clamp(C+ivec2(i,j),ivec2(0),S);vec4 q=texelFetch(tC,t,0);float me=q.a>1.5||q.a<-1e-6?1.:0.;q.a=clamp(q.a-2.*me,0.,1.);vec3 e=enc(q.rgb);vec2 o=c+.5+vec2(i,j)-x;float w=exp(-dot(o,o)*kw);cu+=e*w;K+=q.a*w;W+=w;wc=max(wc,w);m+=e;s+=e*e;k0=min(k0,q.a);k1=max(k1,q.a);if(i==0||j==0){float z=texelFetch(tD,t,0).r;if(z<dz){dz=z;at=vec2(t)+.5;own=me;}}}
cu/=W;K/=W;m/=9.;s=sqrt(max(s/9.-m*m,0.));vec2 T=at*px;vec4 w=iV*vec4(T*2.-1.,dz*2.-1.,1.);vec3 P=w.xyz/w.w;float mv=own>.5?texelFetch(tM,ivec2(at),0).a:0.;bool sd=mv<-1e-6&&mv>-32.;vec4 q=pV*vec4(own>.5&&!sd?P-moved(P):P,1.);vec2 v=sd?told(mv,px):q.xy/q.w*.5+.5-T+jit,h=uv0+v;float a=1.;vec3 o=cu;
if(al<1.&&q.w>0.&&h.x>0.&&h.y>0.&&h.x<1.&&h.y<1.){o=enc(old(h));float l=length(v/pX);vec3 g=s*mix(1.55,1.,sat(l*.25))+.003,e=(o-m)/g;float n=max(abs(e.x),max(abs(e.y),abs(e.z)));if(n>1.)o=m+(o-m)/n;a=max(al*(.12+1.5*wc),.13*sat(l*.12));K=mix(clamp(textureLod(tH,h,0.).a,k0,k1),K,a);}
o0=vec4(dec(mix(o,cu,a)),K);}`, { tC: u(null), tH: u(null), tM: u(null), tD: u(null), iV: u(new T.Matrix4()), pV: u(new T.Matrix4()), px: V2(), pX: V2(), jit: V2(), al: u(1), kw: u(2.3), cs: u(1), uCs: G.uCs, uCp: u(arr(9, () => V4(0, 0, -9, 0))) }),
      less: pass(s2 + 'void main(){o0=(textureLod(tA,uv0+px*vec2(-.25,-.25),0.)+textureLod(tA,uv0+px*vec2(.25,-.25),0.)+textureLod(tA,uv0+px*vec2(-.25,.25),0.)+textureLod(tA,uv0+px*vec2(.25,.25),0.))*.25;}', { tA: u(null), px: V2() }),
      same: pass('uniform sampler2D tA;void main(){o0=textureLod(tA,uv0,0.);}', { tA: u(null) }),
      // a quick turn of the head leaves a little of itself behind
      mob: pass(`uniform sampler2D tA,tD,tC;uniform mat4 iV,pV;uniform vec2 px;uniform float k,cs;uniform vec4 uCs[9],uCp[9];${MOVED}
void main(){float z=textureLod(tD,uv0,0.).r;vec4 w=iV*vec4(uv0*2.-1.,z*2.-1.,1.);vec3 P=w.xyz/w.w;float me=texelFetch(tC,ivec2(uv0*vec2(textureSize(tC,0))),0).a;bool sd=me<-1e-6&&me>-32.;vec4 q=pV*vec4(me<-32.?P-moved(P):P,1.);vec2 v=(sd?-told(me,px):uv0-(q.xy/q.w*.5+.5))*k;float l=length(v/px),M=26.;if(l>M)v*=M/l;if(l<.7){o0=textureLod(tA,uv0,0.);return;}float j=ign(gl_FragCoord.xy)-.5;vec3 s=vec3(0.);float n=0.;for(int i=0;i<9;i++){float t=(float(i)+.5+j)/9.-.5;vec3 c=textureLod(tA,uv0+v*t,0.).rgb;float g=1./(1.+max(c.r,max(c.g,c.b))*.25);s+=c*g;n+=g;}o0=vec4(s/n,textureLod(tA,uv0,0.).a);}`, { tA: u(null), tD: u(null), tC: u(null), iV: u(new T.Matrix4()), pV: u(new T.Matrix4()), px: V2(), k: u(.5), cs: u(1), uCs: G.uCs, uCp: u(arr(9, () => V4(0, 0, -9, 0))) }),
      // and what a lens does to whatever is behind the thing you are looking at
      pre: pass(s2 + dep + `uniform float fo,Kf;void main(){float z=lz(uv0),c=clamp(Kf*(z-fo)/(z*fo),0.,.016)/.016;vec3 s=(textureLod(tA,uv0+px*vec2(-.5,-.5),0.).rgb+textureLod(tA,uv0+px*vec2(.5,-.5),0.).rgb+textureLod(tA,uv0+px*vec2(-.5,.5),0.).rgb+textureLod(tA,uv0+px*vec2(.5,.5),0.).rgb)*.25;o0=vec4(min(s,vec3(14.)),c);}`, { tA: u(null), px: V2(), tD: u(null), nf: V2(), pt: V2(), fo: u(1), Kf: u(0) }),
      gat: pass(s2 + `uniform float asp;void main(){vec4 m=textureLod(tA,uv0,0.);float big=0.;for(int i=0;i<6;i++){float a=float(i)*1.0472;big=max(big,textureLod(tA,uv0+vec2(cos(a)*asp,sin(a))*.008,0.).a);}big=max(big,m.a);if(big<.02){o0=vec4(m.rgb,0.);return;}float R=.016*big,W=.02+m.a*(1.-.97*ss(.30,.75,m.a)),ph=ign(gl_FragCoord.xy)*.6;vec3 s=m.rgb*W;for(int i=0;i<26;i++){float t=sqrt((float(i)+.5)/26.),an=float(i)*2.39996+ph;vec4 q=textureLod(tA,uv0+vec2(cos(an)*asp,sin(an))*t*R,0.);float k=ss(t*big-.12,t*big+.06,q.a)*(.15+q.a);s+=q.rgb*k;W+=k;}o0=vec4(s/W,big);}`, { tA: u(null), px: V2(), asp: u(1) }),
       // so that a small bright light becomes one soft round thing, not a ring of dots
      gaf: pass(s2 + `uniform float asp;void main(){vec4 m=textureLod(tA,uv0,0.);if(m.a<.02){o0=m;return;}vec2 r=max(vec2(asp,1.)*.016*.31*m.a,px*1.3);vec3 s=m.rgb;float W=1.;for(int i=0;i<14;i++){float a=float(i)*2.39996,t=sqrt((float(i)+.8)/14.);vec4 q=textureLod(tA,uv0+vec2(cos(a),sin(a))*r*t,0.);float k=step(.02,q.a);s+=q.rgb*k;W+=k;}o0=vec4(s/W,m.a);}`, { tA: u(null), px: V2(), asp: u(1) }),
      nea: pass(s2 + dep + `uniform float fo;uniform int wh;void main(){vec4 s=vec4(0.);for(int i=0;i<4;i++){vec2 q=uv0+(vec2(i&1,i>>1)-.5)*px;float a=ss(fo*.46,fo*.28,lz(q));if(wh>0)a=1.-a;s+=vec4(min(textureLod(tA,q,0.).rgb,vec3(20.))*a,a);}o0=s*.25;}`, { tA: u(null), px: V2(), tD: u(null), nf: V2(), pt: V2(), fo: u(1), wh: u(0) }),
      ble: pass(s2 + 'void main(){vec4 s=vec4(0.);float W=0.;for(int i=-7;i<=7;i++){float w=exp(-float(i*i)/18.);s+=textureLod(tA,uv0+px*(float(i)+.0),0.)*w;W+=w;}o0=s/W;}', { tA: u(null), px: V2() }),
      down: pass(s2 + 'uniform float th;vec3 g(vec2 o){vec3 c=textureLod(tA,uv0+o*px,0.).rgb;if(th>0.){float l=max(max(c.r,c.g),c.b);c*=sat((l-th)/(1.2*th+.6));c*=min(1.,60./max(l,1e-3));}return c;}void main(){vec3 s=(g(vec2(-.5,-.5))+g(vec2(.5,-.5))+g(vec2(-.5,.5))+g(vec2(.5,.5)))*.125+g(vec2(0))*.125+(g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1)))*.03125+(g(vec2(0,-1))+g(vec2(0,1))+g(vec2(-1,0))+g(vec2(1,0)))*.0625;o0=vec4(s,1.);}', { tA: u(null), px: u(new T.Vector2()), th: u(0) }),
      up: pass(s2 + 'uniform sampler2D tB;uniform float k;uniform vec3 tn;vec3 g(vec2 o){return textureLod(tB,uv0+o*px,0.).rgb;}void main(){vec3 s=g(vec2(0))*4.+(g(vec2(-1,0))+g(vec2(1,0))+g(vec2(0,-1))+g(vec2(0,1)))*2.+g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1));o0=vec4(textureLod(tA,uv0,0.).rgb+s/16.*k*tn,1.);}', { tA: u(null), tB: u(null), px: u(new T.Vector2()), k: u(1), tn: u(V3(1, 1, 1)) }),
      fin: pass(`uniform sampler2D tA,tB,uNz,tF,tS,tN,tG,tD;uniform vec2 nf;uniform float Kf,kS,kL,kN;uniform vec3 bt;
float nz(vec2 q){float d=textureLod(tD,q,0.).r;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}
uniform vec2 px;uniform float ex,kb,sa,gr,op,sd,vig,cat,hot;uniform vec3 wb,flash;
vec3 agx(vec3 c){c=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104)*c;c=sat((log2(max(c,1e-10))+12.47393)/16.5);vec3 a=c*c,b=a*a;c=15.5*b*a-40.14*b*c+31.96*b-6.868*a*c+.4298*a+.1191*c-.00232;c=pow(max(c,0.),vec3(1.56));float l=dot(c,vec3(.2126,.7152,.0722));c=l+(c-l)*1.28*sa;return mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116)*c;}
void main(){vec2 u=uv0,c=u-.5;float asp=px.y/px.x;vec2 q=asp>1.?c*vec2(asp,1.):c*vec2(1.,1./asp);float r2=dot(q,q);vec3 col;
if(op<.97){float r=(1.-op)*7.;vec3 s=vec3(0);for(int i=0;i<12;i++){float k=sqrt((float(i)+.5)/12.),an=float(i)*2.39996+6.28*ign(gl_FragCoord.xy);s+=min(textureLod(tA,u+k*r*2.*vec2(cos(an),sin(an))*px,0.).rgb,vec3(10.));}col=s/12.;}else if(cat>.01){vec2 d=c*r2*cat*.0007;col=vec3(textureLod(tA,u+d,0.).r,textureLod(tA,u,0.).g,textureLod(tA,u-d,0.).b);}else col=textureLod(tA,u,0.).rgb;
if(kS>0.&&op>.97){vec2 p=1./vec2(textureSize(tA,0));
#define TM(x) ((x)/(1.+max((x).r,max((x).g,(x).b))))
vec3 k0=TM(col),a=TM(textureLod(tA,u+vec2(p.x,0.),0.).rgb),b=TM(textureLod(tA,u-vec2(p.x,0.),0.).rgb),e=TM(textureLod(tA,u+vec2(0.,p.y),0.).rgb),g=TM(textureLod(tA,u-vec2(0.,p.y),0.).rgb),lo=min(k0,min(min(a,b),min(e,g))),hi=max(k0,max(max(a,b),max(e,g)));k0=clamp(k0+(k0-(a+b+e+g)*.25)*kS,lo-(hi-lo)*.10,hi+(hi-lo)*.10);k0=clamp(k0,0.,.985);col=k0/(1.-max(k0.r,max(k0.g,k0.b)));}
float far_=0.;if(Kf>0.){float k=textureLod(tA,u,0.).a;if(k>0.){vec4 f_=textureLod(tF,u,0.);col=mix(col,f_.rgb,k);far_=ss(.30,.90,f_.a)*k;}}
if(kN>0.){vec4 n=textureLod(tN,u,0.),g=textureLod(tG,u,0.);if(n.a>.002){vec2 e=1.2/vec2(textureSize(tD,0));float z=min(nz(u),min(min(nz(u+vec2(e.x,0.)),nz(u-vec2(e.x,0.))),min(nz(u+vec2(0.,e.y)),nz(u-vec2(0.,e.y))))),a=ss(kN*.46,kN*.28,z);col=mix(col,g.rgb/max(g.a,.02),a);float A=sat(n.a*1.25);col=mix(col,n.rgb/max(n.a,1e-4),A);}}
if(kL>0.){vec3 b=textureLod(tS,u,3.6).rgb*.6+textureLod(tS,u,4.8).rgb*.4;const vec3 W=vec3(.3,.6,.1);float k=(dot(col,W)+.012)/(dot(b,W)+.012);col*=pow(clamp(k,.2,3.),kL);}
col+=textureLod(tB,u,0.).rgb*bt*kb*(1.-.72*far_);col*=wb*exp2(ex+.55);col*=1.-vig*ss(.10,.80,r2);col=agx(col);
if(op<1.){float H=1./px.y,W=1./px.x,X=c.x*2.,o=op,f=(texture(uNz,vec2(u.x*W/H*1.9,.37)).z-.5)*.030+(texture(uNz,vec2(u.x*W/H*.45,.81)).x-.5)*.10,k=sat((o-.68)/.32),h=(o+2.5*k*k*(3.-2.*k))*1.05,y=1.-u.y,up=.53-h*.62*(1.-X*X/1.4884)-.06*X*X*(1.-o),lo=.53+h*.62*(1.-X*X/1.69)+.03*X*X*(1.-o),s=.024+.055*o,a=sat((y-up-f)/s)*sat((lo-y+f*.6)/s);col*=a*a*(3.-2.*a)*min(1.,o*3.);}
float n=h13(vec3(gl_FragCoord.xy,sd))+h13(vec3(gl_FragCoord.yx,sd+9.))-1.;float L=dot(sat(col),vec3(.3,.6,.1));col+=n*gr*.04*(.35+sqrt(L)*(1.-L)*1.6);col=mix(col,flash,hot);o0=vec4(sat(col)+(h12(gl_FragCoord.xy+sd)-.5)/255.,1.);}`, { tA: u(null), tB: u(null), tF: u(null), tN: u(null), tG: u(null), tD: u(null), nf: V2(), kN: u(0), Kf: u(0), kS: u(0), kL: u(0), tS: u(null), bt: u(V3(1.07, .97, .90)), uNz: G.uNz, px: u(new T.Vector2()), ex: u(0), kb: u(1), sa: u(1), gr: u(.25), op: u(1), sd: u(0), vig: u(.4), cat: u(0), hot: u(0), flash: u(V3(1, 1, 1)), wb: u(V3(1, 1, 1)) }) };
  }
  size(w, h) {
    this.W = w; this.H = h; this.r.setPixelRatio(1); this.r.setSize(w, h, false); this.scale(this.k);
  }
  /** draw at a fraction of the screen's own sharpness when the phone gets warm */
  scale(k) { this.k = k; const q = this.small ? this.letters.tiny : null, w = this.w = q ? q[0] : Math.max(2, Math.round(this.W * k)), h = this.h = q ? q[1] : Math.max(2, Math.round(this.H * k)), was = this.rt, last = was && was.h0 && this.had && !q && this.P && this.P.cpy ? [this.n & 1 ? was.h1 : was.h0, this.n & 1 ? was.ab1 : was.ab0] : null; if (was) for (const q in was) if (was[q] && !(last && last.includes(was[q]))) was[q].dispose(); const R = (d, o = {}) => new T.WebGLRenderTarget(Math.max(2, Math.ceil(w / d)), Math.max(2, Math.ceil(h / d)), { ...HF, type: this.hdr ? T.HalfFloatType : T.UnsignedByteType, ...o }); this.rt = { main: R(1, { samples: q || this.fx === 0 ? 4 : this.samples, depthBuffer: true, ...(q || this.fx === 0 ? {} : { depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType) }) }) }; if (this.rt.main.depthTexture) { this.rt.main.depthTexture.minFilter = this.rt.main.depthTexture.magFilter = T.NearestFilter; for (const k of ['ao', 'ab0', 'ab1']) this.rt[k] = R(2); this.rt.lit = R(1); for (const k of ['h0', 'h1']) this.rt[k] = new T.WebGLRenderTarget(this.W, this.H, { ...HF, type: this.hdr ? T.HalfFloatType : T.UnsignedByteType }); this.rt.half = R(2, this.fx > 1 ? { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter } : {}); this.had = 0; this.rt.pre = R(2); this.rt.gat = R(2); } this.R_ = R; this.nb = 4; for (let i = 1; i <= this.nb; i++) { this.rt['d' + i] = R(2 ** (i + 1)); if (i < this.nb) this.rt['u' + i] = R(2 ** (i + 1)); } if (last) { const t = this.rt, m = this.P.cpy, to = this.r.getRenderTarget(); if (t.h0) { for (const [a, l] of [[last[0], [t.h0, t.h1, t.half]], [last[1], [t.ab0, t.ab1]]]) for (const b of l) { m.uniforms.tA.value = a.texture; this.blit(m, b); } this.had = 1; } last.forEach(q => q.dispose()); this.r.setRenderTarget(to); } this.cam.aspect = q ? q[2] : w / h; }
  /** Have the graphics chip get everything in a scene ready a little at a time, while the page goes on.  Met all at once at the first drawing, it would stop the page for seconds */
  async warm(o, say = () => { }, only = null) { families(o); let a = 0, b = 0; await Promise.all([this.learn(o, f => { a = Math.max(a, f); return say((a + b) / 2); }, only), this.meet(o, f => { b = Math.max(b, f); return say((a + b) / 2); }, null, only)]); }
  every(o, seen = () => true) { const l = []; for (const s of [].concat(o)) s.traverse(m => { if (m.material && !m.userData.part && seen(m)) l.push([m, s]); }); return l; }
  /** first the shaders.  The chip can take in several side by side if it is handed them all before it is asked to join any */
  async learn(o, say = () => { }, only = null) {
    const r = this.r, gl = r.getContext(), P = r.info.programs, side = r.extensions.has('KHR_parallel_shader_compile'), all = this.every(o, only || undefined); let fly = [], join = [], t = now(), n = 0, size = BATCH;
    const go = () => { join.forEach(p => gl.linkProgram(p)); join = []; this.step = now(); }, turn = async w => { await say(n / all.length); await (w ? wait(w) : breath()); t = now(); }, land = async k => { if (side) while (!this.blind) { const a = now(), m = fly.length; fly = fly.filter(p => !p.isReady()); if (fly.length < m) this.step = a; if (now() - a > 60) size = Math.max(1, size >> 1); if (fly.length <= k) return; if (a - this.step > PATIENCE) this.blind = 1; else await turn(8); } while (fly.length > k) { fly.shift().getUniforms(); if (now() - t > 40) await turn(0); } };
    for (const [m, s] of all) {
      const k = P.length; if (side) gl.linkProgram = p => join.push(p); try { r.compile(m, this.cam, s); } finally { if (side) delete gl.linkProgram; } n++; for (let i = k; i < P.length; i++) fly.push(P[i]);
      if (join.length >= size) { go(); await turn(0); await land(Math.min(FLY, size)); } else if (!side) await land(0); if (now() - t > 40) { go(); await turn(0); }
    }
    go(); await land(0);
  }
  /** Wait until the chip has done everything it was given.  A phone that is handed too much in one go does not get slow: it stops, and drops the page.  A chip that never answers is not asked again: a short pause has to do */
  async rest(most = 3000) { const gl = this.r.getContext(); if (this.mute) return wait(40); const t = now(), f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); if (!f) return wait(20); for (;;) { await wait(0); if (gl.isContextLost() || gl.getSyncParameter(f, gl.SYNC_STATUS) === gl.SIGNALED) break; if (now() - t > most) { this.mute = 1; break; } } gl.deleteSync(f); }
  /** and the things themselves: each drawn once where nobody sees, a few at a time, as soon as its shader is there.  only: which of them; put: also what is put away for now */
  async meet(o, say = () => { }, to = null, only = null, put = false) {
    const r = this.r, c = this.cam, met = to ? new WeakSet() : this.met ||= new WeakSet(), out = m => { for (let q = m; q; q = q.parent) if (!q.visible) return true; return false; }, all = this.every(o, m => !met.has(m) && (!only || only(m)) && (put || !out(m))), seen = new Set(), set = m => [].concat(m.material).every(x => { const p = r.properties.get(x).currentProgram; return p && p.isReady(); }); let t = now(), n = 0, k = 0;
    for (const [m, s] of all) {
      for (const T0 = now(); !this.blind && !set(m);) { if (now() - Math.max(T0, this.step || 0) > PATIENCE) { this.blind = 1; break; } await say(n / all.length); await wait(8); t = now(); }
      const q = c.layers.mask, off = []; if (put) for (let q = m; q; q = q.parent) if (!q.visible) { off.push(q); q.visible = true; } c.layers.set(30); m.layers.enable(30); r.setRenderTarget(to ? to() : this.rt.main); r.render(s, c); m.layers.disable(30); c.layers.mask = q; for (const q of off) q.visible = false; n++; met.add(m); if (!seen.has(m.material)) { seen.add(m.material); k++; }
      if (k > (put ? 0 : 2) || now() - t > 16) { await say(n / all.length); await this.rest(); t = now(); k = 0; }
    }
    await say(1);
  }
  /** the passes that finish a frame, got ready the same way */
  async passes() { await this.ready(Object.values(this.P)); this.draw(new T.Scene(), { ex: -9, lens: .1 }); }
  async ready(l) { const s = new T.Scene(); for (const m of l) s.add(new T.Mesh(fsq.geometry, m)); await this.learn(s); }
  /** the place all round one spot, for shiny things to see.  Drawn on the same sort of sheet as the screen's picture, so that nothing has to be got ready twice */
  round(k, sc) { for (let i = 0; i < 6; i++) this.way(k, sc, i); }
  way(k, sc, i) {
    const r = this.r, c = k.renderTarget, x = c.texture, a = x.mipmapsAutoUpdate, t = this.wt && this.wt.width === c.width && this.wt.samples === this.rt.main.samples ? this.wt : (this.wt && this.wt.dispose(), this.wt = new T.WebGLRenderTarget(c.width, c.height, { ...HF, type: this.hdr ? T.HalfFloatType : T.UnsignedByteType, samples: this.rt.main.samples, depthBuffer: true })), m = this.same ||= pass('uniform sampler2D tA;void main(){o0=texelFetch(tA,ivec2(gl_FragCoord.xy),0);}', { tA: u(null) }); if (k.coordinateSystem !== r.coordinateSystem) { k.coordinateSystem = r.coordinateSystem; k.updateCoordinateSystem(); } k.updateMatrixWorld(true);
    r.setRenderTarget(t); r.setClearColor(0, 1); r.clear(true, true, false); r.render(sc, k.children[i]); x.mipmapsAutoUpdate = a && i === 5; m.uniforms.tA.value = t.texture; this.blitFace(m, c, i); x.mipmapsAutoUpdate = a; r.setRenderTarget(null); if (i === 5) { t.dispose(); this.wt = null; }
  }
  /** Look down once from where the moon is, and remember how far its light gets.  to: which way it is; at: the middle of the place; half: how far that goes to either side, as seen from there; not: what to leave out */
  moon(sc, to, at, half, { not = () => false, px = 1024, k = .85, bias = .022, old = null } = {}) {
    if (!this.hdr) return null; const r = this.r, L = V3(...to).normalize(), C = V3(...at), X = V3(0, 0, 1).cross(L).normalize(), Y = L.clone().cross(X), [hw, hh] = half, rt = old ? old.rt : new T.WebGLRenderTarget(px, Math.min(2048, Math.ceil(px * hh / hw / 64) * 64), { type: T.HalfFloatType, format: T.RedFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false, depthBuffer: true }), l = this.blockers(sc, not); this.depths(); const d = this.du; d.uFace.value = -1; d.uC.value.copy(C); d.uL.value.copy(L); d.uX.value.copy(X); d.uY.value.copy(Y); d.uHf.value.set(hw, hh); this.depthTo(rt, sc, l);
    return { map: rt.texture, rt, M: new T.Matrix4().set(X.x / 2 / hw, X.y / 2 / hw, X.z / 2 / hw, .5 - C.dot(X) / 2 / hw, Y.x / 2 / hh, Y.y / 2 / hh, Y.z / 2 / hh, .5 - C.dot(Y) / 2 / hh, -L.x, -L.y, -L.z, C.dot(L), 0, 0, 0, 1), K: V4(k, .5 / hw, .5 / hh, bias) };
  }
  /** everything that stands in the way of light: plain things, and the needles, which are put together by their own shader */
  blockers(sc, not = () => false) { const l = [], g = []; sc.traverseVisible(o => { if (!o.isMesh || o.userData.noShadow || not(o)) return; const ne = o.geometry.attributes.iA && o.geometry.attributes.iX; if (ne) return void g.push(o); if (!(o.geometry.isInstancedBufferGeometry && !o.isInstancedMesh) && ![].concat(o.material).some(q => q.transparent || q.depthWrite === false)) l.push(o); }); return [l, g]; }
  /** draw only how far away things are, seen from one spot (six ways round) or from very far off */
  depths() { if (this.dm) return this.dm; const VS = ne => `${ne ? 'in vec4 iA,iX,iY;' : ''}uniform vec3 uC,uL,uX,uY;uniform vec2 uHf;uniform int uFace;out vec3 vD;void main(){${ne ? 'vec3 X=iX.xyz,Y=iY.xyz,Z=cross(X,Y),p=position*vec3(1.,1.35,1.35)*iA.w;vec3 w=iA.xyz+X*p.x+Y*p.y+Z*p.z;' : 'mat4 M=modelMatrix;\n#ifdef USE_INSTANCING\nM=M*instanceMatrix;\n#endif\nvec3 w=(M*vec4(position,1.)).xyz;'}
if(uFace<0){vec3 q=w-uC;vD=vec3(-dot(q,uL),0.,0.);gl_Position=vec4(dot(q,uX)/uHf.x,dot(q,uY)/uHf.y,vD.x/90.,1.);return;}vec3 d=w-uC;vD=d;int a=uFace/2;float s=uFace%2==0?1.:-1.,m=s*(a==0?d.x:a==1?d.y:d.z);vec2 q=a==0?d.yz:a==1?d.xz:d.xy;const float n=.02,f=14.;gl_Position=vec4(q,m*(f+n)/(f-n)-2.*f*n/(f-n),m);}`, un = this.du = { uC: u(V3()), uL: u(V3()), uX: u(V3()), uY: u(V3()), uHf: u(new T.Vector2(1, 1)), uFace: u(0) }, mk = ne => new T.ShaderMaterial({ glslVersion: T.GLSL3, side: T.DoubleSide, uniforms: un, vertexShader: VS(ne), fragmentShader: 'precision highp float;uniform int uFace;in vec3 vD;layout(location=0) out vec4 o0;void main(){o0=vec4(uFace<0?vD.x:length(vD),0.,0.,1.);}' }); const c = new T.OrthographicCamera(-90, 90, 90, -90, -90, 90); c.layers.set(29); return this.dm = { a: mk(0), b: mk(1), c }; }
  depthTo(rt, sc, [l, g]) { const r = this.r, { a, b, c } = this.depths(); r.setRenderTarget(rt); r.setClearColor((this.ck ||= new T.Color()).setRGB(1e3, 0, 0, T.LinearSRGBColorSpace), 1); r.clear(true, true, false); for (const [q, m] of [[l, a], [g, b]]) { if (!q.length) continue; q.forEach(o => { o.layers.enable(29); const d = o.userData.dim; if (d) { d.instanceCount = Math.min(d.userData.most, o.geometry.instanceCount); o.userData.full = o.geometry; o.geometry = d; } }); sc.overrideMaterial = m; r.render(sc, c); q.forEach(o => { o.layers.disable(29); if (o.userData.full) { o.geometry = o.userData.full; o.userData.full = null; } }); } sc.overrideMaterial = null; r.setRenderTarget(null); }
  /** From under the floor, straight up: how high above it the lowest thing hangs or stands, for every spot of an oblong.  at: [middle x, y, how far to either side x, y] */
  headroom(sc, at, not, old = null, px = 512) { if (!this.hdr) return null; const [x, y, a, b] = at, rt = old || new T.WebGLRenderTarget(px, Math.ceil(px * b / a / 16) * 16, { type: T.HalfFloatType, format: T.RedFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false, depthBuffer: true }), [l] = this.blockers(sc, not); this.depths(); const d = this.du; d.uFace.value = -1; d.uC.value.set(x, y, 0); d.uL.value.set(0, 0, -1); d.uX.value.set(1, 0, 0); d.uY.value.set(0, 1, 0); d.uHf.value.set(a, b); this.depthTo(rt, sc, [l, []]); return rt; }
  /** How far the light of up to three lamps gets, in all directions: a sheet for each of the six ways from each of them, taken one at a time */
  lampsheet(n = 768) { if (!this.hdr) return null; if (!this.la) { const o = { type: T.HalfFloatType, format: T.RedFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false }; this.la = new T.WebGLArrayRenderTarget(n, n, 18, { ...o, depthBuffer: false }); this.lt = new T.WebGLRenderTarget(n, n, { ...o, depthBuffer: true }); this.lm = pass('uniform sampler2D tA;void main(){o0=texelFetch(tA,ivec2(gl_FragCoord.xy),0);}', { tA: u(this.lt.texture) }); } return this.la.texture; }
  /** p: where the lamp hangs; i: which lamp; f: which way; l: what stands in the light, or nothing */
  lampway(sc, p, i, f, l) { this.depths(); this.du.uC.value.set(...p); this.du.uFace.value = f; this.depthTo(this.lt, sc, l || [[], []]); this.blitFace(this.lm, this.la, i * 6 + f); this.r.setRenderTarget(null); }
  blit(m, to) { fsq.material = m; this.r.setRenderTarget(to); this.r.render(fss, fsc); }
  blitFace(m, to, f) { fsq.material = m; this.r.setRenderTarget(to, f); this.r.render(fss, fsc); }
  /** px on screen per metre at one metre */
  aim(cam = this.cam, h = this.h) { cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); G.uEye.value.setFromMatrixPosition(cam.matrixWorld); G.uPx.value = 2 * Math.tan(cam.fov * PI2) / h; }
  /** halo: how the glow round bright things warms as it spreads, as it does on film */
  draw(scene, { ex = 0, bloom = 1, th = 1, sa = 1, open = 1, vig = .4, eyes = 0, wb = null, hot = 0, flash = null, grain = .25, crack = null, page = null, shade = .9, lens = 0, focus = 1.6, glow = null, blur = .5, beam = null, close = false, halo = [1.02, .95, .88] } = {}) {
    const small = !!(page && page.small); if (small !== !!this.small) { this.small = small; this.scale(this.k); } const { r, rt, P } = this, c = this.cam, seen = this.fx > 1 && rt.half || null; this.aim();
    // each frame looks a hair's breadth aside from the last; what was seen before is kept, unless she has turned right round or gone somewhere else
    const D = rt.main.depthTexture, on = D && open > .5, ta = !!D && !page && !this.plain, w = this.w, h = this.h, M = this.M_ ||= { vp: new T.Matrix4(), iv: new T.Matrix4(), was: new T.Matrix4(), e: V3(), f: V3(), e0: V3(), f0: V3(), v: V4() }, n = this.n = ((this.n || 0) + 1) % 4096, j = ta ? ASIDE[n % ASIDE.length] : [0, 0], fr = ta ? n * .61803399 % 1 : 0;
    M.vp.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); M.e.setFromMatrixPosition(c.matrixWorld); M.f.set(0, 0, -1).transformDirection(c.matrixWorld); const far = M.e.distanceTo(M.e0), turn = Math.acos(Math.min(1, M.f.dot(M.f0))), cut = !this.had || scene !== this.sc_ || far > .7 || turn > .6; this.sc_ = scene;
    if (ta) { const e = c.projectionMatrix.elements; e[8] -= 2 * j[0] / w; e[9] -= 2 * j[1] / h; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); } M.iv.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse).invert();
    G.uJi.value.set(j[0] / w, j[1] / h, w, h); G.uSs.value.set(ta && !cut && seen ? 1 : 0, fr, ta ? 1 : 0, ta && !rt.main.samples ? 1 : 0); G.uLb.value = ta ? Math.max(-1, Math.log2(w / this.W)) : 0; G.uPV.value.copy(M.was); G.uSeen.value = seen ? seen.texture : null; G.uDeep.value = rt.ao ? rt.ao.texture : null;
    this.shut = open <= .002; r.setRenderTarget(rt.main); crack ? r.setClearColor((this.ck ||= new T.Color()).setRGB(crack.x, crack.y, crack.z, T.LinearSRGBColorSpace), 1) : r.setClearColor(0, 1); r.clear(true, true, false); if (open > .002) r.render(scene, c);
    const set = (m, o) => { for (const k in o) { const q = m.uniforms[k], v = o[k]; Array.isArray(v) ? q.value.set(...v) : v && (v.isMatrix4 || v.isMatrix3) ? q.value.copy(v) : q.value = v; } return m; }, t = Math.tan(c.fov * PI2), O = { tD: D, nf: [c.near, c.far], pt: [t * c.aspect, t] }, e = c.matrixWorld.elements; let img = rt.main, dim = null;
    if (on) {
      if (shade > 0) { const kv = P.ao.uniforms.kv.value; for (let i = 0; i < 3; i++) { const q = G.uKL.value[i], k = G.uKC.value[i]; M.v.set(q.x, q.y, q.z, 1).applyMatrix4(c.matrixWorldInverse); kv[i].set(M.v.x, M.v.y, -M.v.z, k.x * .3 + k.y * .6 + k.z * .1); } P.ao.uniforms.cB.value.set(e[0], e[4], -e[8], e[1], e[5], -e[9], e[2], e[6], -e[10]); P.ao.uniforms.eye.value.copy(M.e); if (beam && this.fx > 1) set(P.ao, { wr: beam.at, wd: beam.to, wn: beam.panes }); else P.ao.uniforms.wn.value.y = 0; this.blit(set(P.ao, { ...O, px: [1 / w, 1 / h], fr }), rt.ao); dim = n & 1 ? rt.ab1 : rt.ab0; this.blit(set(P.aob, { tA: rt.ao.texture, px: [1 / rt.ao.width, 1 / rt.ao.height], tP: (n & 1 ? rt.ab0 : rt.ab1).texture, iV: c.matrixWorld, pV: M.was, pt: O.pt, al: ta && !cut ? .16 : 1 }), dim); }
      const m = P.mix, U = m.uniforms; U.cB.value.set(e[0], e[4], -e[8], e[1], e[5], -e[9], e[2], e[6], -e[10]); U.eye.value.copy(M.e); for (let i = 0; i < 6; i++) { const q = this.fx > 0 && glow && glow[i]; if (q) { U.gP.value[i].set(...q[0], q[1]); U.gC.value[i].set(...q[2]); } else U.gP.value[i].w = 0; }
      this.blit(set(m, { ...O, tA: rt.main.texture, tO: dim ? dim.texture : null, po: [1 / rt.ao.width, 1 / rt.ao.height], kO: dim ? shade : 0, kC: dim ? shade * .55 : 0, fo: focus, Kf: lens, wc: beam && dim ? beam.c : [0, 0, 0] }), rt.lit); img = rt.lit;
    }
    if (ta) { const a = n & 1 ? rt.h1 : rt.h0, b = n & 1 ? rt.h0 : rt.h1, S = Math.max(.2, G.uCs.value[0].w / .1), up = this.W / w; this.blit(set(P.taa, { tC: img.texture, tM: rt.main.texture, tH: b.texture, tD: D, iV: M.iv, pV: M.was, px: [1 / w, 1 / h], pX: [1 / this.W, 1 / this.H], jit: [j[0] / w, j[1] / h], kw: 1.45 * up * up, al: cut ? 1 : .085, cs: S }), a); img = a; this.blit(set(P.less, { tA: a.texture, px: [1 / rt.half.width, 1 / rt.half.height] }), rt.half);
      if (blur > 0 && !cut && open > .9 && turn / G.uPx.value + far / Math.max(focus, .5) / G.uPx.value > 5) { rt.mob ||= this.R_(1); this.blit(set(P.mob, { tA: a.texture, tD: D, tC: rt.main.texture, iV: M.iv, pV: M.was, px: [1 / w, 1 / h], k: blur, cs: S }), rt.mob); img = rt.mob; } }
    let src = ta ? rt.half : img; for (let i = 1; i <= this.nb; i++) { this.blit(set(P.down, { tA: src.texture, px: i === 1 && !ta ? [2 / w, 2 / h] : [1 / src.width, 1 / src.height], th: i === 1 ? th : 0 }), rt['d' + i]); src = rt['d' + i]; }
    for (let i = this.nb - 1; i >= 1; i--) { this.blit(set(P.up, { tA: rt['d' + i].texture, tB: src.texture, px: [1 / src.width, 1 / src.height], k: 1, tn: halo }), rt['u' + i]); src = rt['u' + i]; }
    if (on && lens > 0) { this.blit(set(P.pre, { ...O, tA: ta ? rt.half.texture : img.texture, px: ta ? [0, 0] : [1 / w, 1 / h], fo: focus, Kf: lens }), rt.pre); this.blit(set(P.gat, { tA: rt.pre.texture, px: [1 / rt.pre.width, 1 / rt.pre.height], asp: 1 / c.aspect }), rt.gat); this.blit(set(P.gaf, { tA: rt.gat.texture, px: [1 / rt.gat.width, 1 / rt.gat.height], asp: 1 / c.aspect }), rt.pre); }
    const nb = on && lens > 0 && close && this.fx > 0; if (nb) { rt.n0 ||= this.R_(4); rt.n1 ||= this.R_(4); rt.n2 ||= this.R_(4); const a = ta ? rt.half : img, W = rt.n0.width, H = rt.n0.height, r_ = .0040; for (const [wh, to] of [[0, rt.n0], [1, rt.n1]]) { this.blit(set(P.nea, { ...O, tA: a.texture, px: [2 / a.width, 2 / a.height], fo: focus, wh }), to); this.blit(set(P.ble, { tA: to.texture, px: [r_ / c.aspect, 0] }), rt.n2); this.blit(set(P.ble, { tA: rt.n2.texture, px: [0, r_] }), to); } }
    const f = P.fin; set(f, { kN: nb ? focus : 0, tN: nb ? rt.n0.texture : null, tG: nb ? rt.n1.texture : null, tD: nb ? D : null, nf: [c.near, c.far],  tS: seen ? seen.texture : null, kL: ta && seen ? .16 : 0, kS: ta ? .55 : 0, Kf: on ? lens : 0, tF: on ? rt.pre.texture : null, tA: img.texture, tB: src.texture, px: small ? [1 / w, 1 / h] : [1 / this.W, 1 / this.H], ex, kb: .10 * bloom, bt: [1.05, halo[1], halo[2]], sa, op: open, sd: (G.uT.value * 61.7) % 100, vig, cat: eyes, hot, gr: grain }); if (wb) f.uniforms.wb.value.set(...wb); else f.uniforms.wb.value.set(1, 1, 1); if (flash) f.uniforms.flash.value.set(...flash); this.blit(f, page ? this.letters.into(small) : null); if (page) this.letters.show(page, small, G.uT.value); r.info.reset();
    M.was.copy(M.vp); M.e0.copy(M.e); M.f0.copy(M.f); for (const p of [P.taa, P.mob]) p.uniforms.uCp.value.forEach((v, i) => v.copy(G.uCs.value[i])); this.had = 1; if (ta) c.updateProjectionMatrix();
  }
}
const PI2 = Math.PI / 360;
const halton = (i, b) => { let f = 1, r = 0; for (; i > 0; i = Math.floor(i / b)) { f /= b; r += f * (i % b); } return r; }, ASIDE = arr(16, i => [halton(i + 1, 2) - .5, halton(i + 1, 3) - .5]);
