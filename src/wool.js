// The rug, thick: thousands of short ends of wool, each lit where it stands, brushed this way and that, and trodden down wherever he is.
// Only the part of it before the lens is there; it goes along with whoever looks, a whole tuft at a time, so that nothing swims.
import * as T from 'three';
import { max, min, clamp } from './lib.js';
import { G, u, COMMON, LIGHT, LAMPS, TOUCH } from './gfx.js';
import { HALL, HALLGL } from './room.js';
/** the tone that brushing gives it, the same near by and far away.  ln: which way it lies */
export const BRUSHED = 'vec2 brushed(vec2 X){vec2 a=textureLod(uNz,X*.105,0.).xy,b=textureLod(uNz,X*.31+.37,0.).yx;return ((a-.5)*1.5+(b-.5)*.8)*1.25;}float brushtone(vec2 X){vec2 v=X-uEye.xy;return 1.+.42*clamp(dot(brushed(X),v/max(length(v),.05)),-.8,.8);}';
export const TINT = 'vec3(.80,.72,.76)';
const CELL = TOUCH ? .0078 : .0066, N = TOUCH ? 172 : 236;
export class Wool {
  /** map: the light that was painted on the rug (three uniforms), art: its pattern, at: where its middle is and how far it goes to either side */
  constructor(map, art, at) {
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -1, .55, 0, 1, .55, 0, -1, 1, 0, 1, 1, 0]), 3)); g.setIndex([0, 1, 3, 0, 3, 2, 2, 3, 5, 2, 5, 4]); g.instanceCount = N * N; this.at = at; this.un = { uGo: u(new T.Vector4(0, 0, CELL, N)), uMid: u(new T.Vector3(0, 0, 1)), uRg: u(new T.Vector4(...at)), uCl: u(null), uHt: u(.0125) };
    this.m = new T.ShaderMaterial({ glslVersion: T.GLSL3, side: T.DoubleSide, uniforms: { ...G, uLA: map.uLA, uLB: map.uLB, uLr: map.uLr, uFA: u(art), uHall: HALL, ...this.un }, vertexShader: `#define BT 2
#define HT 3
#define MB 2
#define MH 3
out vec3 vC;out vec3 vS;${COMMON}${LIGHT}${LAMPS}
uniform highp sampler2D uCl;uniform sampler2D uFA,uLA,uLB,uSm0,uSm1;uniform vec4 uLr,uGo,uRg;uniform vec3 uMid;uniform float uHt;uniform mat4 uSh[2];uniform vec4 uShK[2];uniform vec2 uShG;
${BRUSHED}
${HALLGL}
float his(sampler2D m,mat4 M,vec4 k,vec3 P,float a){vec4 q=M*vec4(P,1.);if(q.w<=0.)return 1.;vec2 c=q.xy/q.w;if(max(abs(c.x),abs(c.y))>1.)return 1.;c=c*.5+.5;float h=0.;for(int i=0;i<4;i++){float r=sqrt((float(i)+.5)/4.),t=a+float(i)*2.39996;h+=step(textureLod(m,c+vec2(cos(t),sin(t))*r*k.y*.55,0.).r,q.w-.02);}return 1.-h*.25*k.x;}
// the moon through the window: the same few steps for every tuft, so that neighbours agree
float moonwool(vec3 P){if(uMnK.x<=0.)return 0.;vec3 q=(uMnM*vec4(P+vec3(0.,0.,uMnK.w),1.)).xyz;if(max(abs(q.x-.5),abs(q.y-.5))>.49)return 0.;float z0=q.z-uMnK.w,s=0.;for(int i=0;i<10;i++){float r=sqrt((float(i)+.5)/10.)*.042,t=float(i)*2.39996;s+=step(z0,textureLod(uMn,q.xy+vec2(cos(t),sin(t))*r*uMnK.yz,0.).r);}return s*.1;}
void main(){gl_Position=vec4(2.,2.,2.,1.);vC=vS=vec3(0.);int n=int(uGo.w),id=gl_InstanceID;vec2 c=vec2(id%n,id/n)-uGo.w*.5+uGo.xy+.5;vec3 h=h33(vec3(c,1.7));vec2 X=(c+(h.xy-.5)*.95)*uGo.z,l=X-uRg.xy,e2=uRg.zw-abs(l);float e=min(e2.x,e2.y);if(e<.003)return;
float fd=ss(1.,.42,distance(X,uMid.xy)/uMid.z);if(fd<fract(h.z*7.31+h.x*3.17)*.98+.01)return;fd=mix(.62,1.,fd);float z0=.0095+.0022*sin(l.x*3.+l.y*2.2)*sin(l.y*4.1);vec4 cp=projectionMatrix*viewMatrix*vec4(X,z0+.005,1.);if(cp.w<.03||abs(cp.x)>cp.w*1.04+.02||cp.y>cp.w*1.04+.02||cp.y<-cp.w*1.04-.03)return;
vec2 cu=l/(uRg.zw*2.)+.5;float room=9.;for(int i=0;i<4;i++)room=min(room,textureLod(uCl,cu+(vec2(i&1,i>>1)-.5)*.018/uRg.zw*.5,0.).r);float ht=min(uHt*(.74+.52*h.z)*fd*ss(.002,.020,e),room-z0-.0015);if(ht<.0022)return;
vec2 ln=brushed(X)*.62+(h.xy-.5)*.62;
// trodden down
float pr=0.;for(int i=0;i<9;i++){vec4 b=uCs[i];if(b.w<=0.)continue;vec2 d=X-b.xy;float q=length(d)/b.w;if(q>1.5)continue;float un=b.z-b.w*sqrt(max(1.-min(q*q,1.)*.7,0.))-z0,k=ss(1.45,.85,q)*ss(ht*1.5,ht*.1,un);pr=max(pr,k);ln+=d/max(length(d),1e-4)*k*1.3;}ht*=mix(1.,.20,pr);
float t=position.y,s=position.x;vec3 R=vec3(X,z0-.0015),ax=normalize(vec3(ln,1.)),P=R+vec3(ln*ht*(.35*t+.65*t*t),ht*(t-.18*dot(ln,ln)*t*t)),V=normalize(uEye-P),si=normalize(cross(ax,V)+1e-6);float w=uGo.z*(.80+.24*h.z);w=max(w,uPx*distance(uEye,P)*.55);P+=si*w*s;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
vec3 al=textureLod(uFA,l/uRg.zw,2.2).rgb;al*=al*${TINT}*brushtone(X)*(.87+.26*h.x);vec2 lu=(X-uLr.xy)*uLr.zw;vec3 la=textureLod(uLA,lu,0.).rgb,lb=textureLod(uLB,lu,0.).rgb;la*=la;vec3 E=(la.x*uG[0]+la.y*uG[1]+la.z*uG[2]+lb.r*lb.r*uG[3])*vec3(lb.g*2.,2.*(1.5-lb.g-lb.b),lb.b*2.);
vec3 Q=vec3(X,z0+ht),up=vec3(0.,0.,1.);float q_=under(Q,up);E*=q_;float an=6.2832*textureLod(uNz,X*2.3,0.).x;if(uDn>0)for(int i=0;i<4;i++){if(i>=uDn)break;vec3 L;float D,r;vec3 k=sent(i,Q,L,D,r);if(max(k.r,k.b)<.004)continue;float sd=sqrt(max(1.-L.z*L.z,0.));k*=max(L.z,0.)*mix(.55,.98,t)+sd*t*(.20+.16*dot(ln,L.xy));k*=uDp[i].w>2.5?moonwool(Q):seen_(i,Q,up,L,D,r,an);if(uShK[0].x>0.&&i==int(uShG.x))k*=his(uSm0,uSh[0],uShK[0],Q,an);if(uShK[1].x>0.&&i==int(uShG.y))k*=his(uSm1,uSh[1],uShK[1],Q,an);E+=max(k,0.)*mix(1.,q_,.65);}E+=hall_(Q,up)*q_;
vC=al*E*mix(.50,1.26,t)*mix(1.,.80,pr);vS=vec3(s,t,h.z);}`, fragmentShader: `precision highp float;in vec3 vC;in vec3 vS;uniform vec4 uSs;layout(location=0) out vec4 o0;
float hs(float n){return fract(sin(n)*43758.5453);}
void main(){float s=vS.x,t=vS.y,z=floor(vS.z*997.)*.37,f=(s+.13*sin(t*4.+z))*2.7+z,k=floor(f),e=f-k,a=hs(k*12.9898+z),b=hs(k*39.346+z*1.7),fine=clamp(1.4-1.6*fwidth(f),0.,1.),top=1.-.36*s*s-.30*a;
float al=smoothstep(top+.03,top-.12,t)*smoothstep(1.,.74,abs(s)+.16*b*t);
if(al<fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*floor(uSs.y*64.),vec2(.06711056,.00583715)))))discard;
float c=mix(.62,1.10,sqrt(max(1.-.92*s*s,0.)))*mix(1.,(.80+.40*b)*(.78+.36*sin(3.1416*e)),fine)*mix(.74,1.16,smoothstep(.15,1.,t/top));
o0=vec4(min(vC*c,vec3(40.)),1.);}` });
    this.o = new T.Mesh(g, this.m); this.o.frustumCulled = false; this.o.renderOrder = -11; this.o.userData.noShadow = 1; this.o.userData.n = 'wool'; this.o.visible = false;
  }
  /** a tired phone gets a smaller patch of it */
  dense(k) { this.q = k; }
  /** lay it out before the lens */
  before(cam) {
    const e = cam.matrixWorld.elements, x = e[12], y = e[13], z = e[14], fx = -e[8], fy = -e[9], fz = -e[10], f = Math.hypot(fx, fy) || 1, half = N * CELL / 2, a = Math.atan2(-fz, f) + cam.fov * Math.PI / 360 * .92, near = a > .05 ? .92 * z / Math.tan(Math.min(a, 1.5)) : 9, d = clamp(near, 0, 1.6) + half * .60 * Math.cos(Math.min(1.2, Math.max(0, a - .6))), X = x + fx / f * d, Y = y + fy / f * d;
    this.un.uMid.value.set(X, Y, half * (this.q || 1)); const g = this.un.uGo.value; g.x = Math.round(X / CELL); g.y = Math.round(Y / CELL);
  }
}
