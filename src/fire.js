// The fire on the hearth: burning gas with depth to it, followed along every line of sight, with the logs standing in it.
import * as T from 'three';
import { cos, sin, max } from './lib.js';
import { G, u, V3, V4, COMMON } from './gfx.js';
/** how the logs lie: along, back, up, which way they point, how they tip, how thick, how long */
export const LOGS = [[-.02, .02, .165, .10, .02, .050, .56], [.06, -.10, .160, -.22, 0, .044, .50], [-.05, -.03, .245, .55, .10, .040, .46], [.09, .03, .245, -.60, -.08, .036, .42], [-.12, -.13, .150, .32, 0, .030, .30]];
/** each flame: along, back, where it starts, how high; how wide, which one, how lively */
const TONGUE = [[[-.02, .04, .10, .47], [.118, .13, 1]], [[-.135, -.01, .08, .35], [.084, .41, 1.15]], [[.115, .05, .10, .40], [.092, .67, 1.08]], [[.045, -.07, .10, .25], [.056, .29, 1.3]], [[-.205, .05, .09, .19], [.048, .83, 1.4]], [[.205, -.01, .08, .21], [.050, .55, 1.35]], [[-.065, -.085, .06, .17], [.044, .97, 1.5]], [[.130, -.10, .05, .12], [.038, .07, 1.6]]];
/** at: the middle of the hearth, on the embers; fire: how strongly it burns */
export function flames(at, fire) {
  const lo = [-.38, -.165, 0], hi = [.38, .165, .64], g = new T.BoxGeometry(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]); g.translate(at[0], at[1], at[2] + hi[2] / 2);
  const ends = s => LOGS.map(([x, y, z, ro, ti, R, L]) => V4(x + s * L / 2 * cos(ro), y + s * L / 2 * sin(ro), z + s * L / 2 * sin(ti) - at[2], R)), f = v => v.toFixed(4);
  const m = new T.ShaderMaterial({ glslVersion: T.GLSL3, side: T.FrontSide, transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { ...G, uFi: fire, uAt: u(V3(...at)), uLa: u(ends(-1)), uLb: u(ends(1)) },
    vertexShader: 'out vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `precision highp float;in vec3 vP;layout(location=0) out vec4 o0;uniform sampler2D uNz;uniform float uT,uFi,uPx;uniform vec3 uEye,uAt;uniform vec4 uLa[5],uLb[5];${COMMON}
const vec4 F[8]=vec4[8](${TONGUE.map(([q]) => `vec4(${q.map(f).join()})`).join()});const vec3 W[8]=vec3[8](${TONGUE.map(([, q]) => `vec3(${q.map(f).join()})`).join()});
float cap(vec3 ro,vec3 rd,vec3 pa,vec3 pb,float r){vec3 ba=pb-pa,oa=ro-pa;float bb=dot(ba,ba),bd=dot(ba,rd),bo=dot(ba,oa),ro_=dot(rd,oa),oo=dot(oa,oa),a=bb-bd*bd,b=bb*ro_-bo*bd,c=bb*oo-bo*bo-r*r*bb,h=b*b-a*c;if(h>=0.){float t=(-b-sqrt(h))/a,y=bo+t*bd;if(y>0.&&y<bb)return t;vec3 oc=y<=0.?oa:ro-pb;b=dot(rd,oc);c=dot(oc,oc)-r*r;h=b*b-c;if(h>0.)return -b-sqrt(h);}return 1e9;}
void main(){vec3 ro=uEye-uAt,rd=normalize(vP-uEye),c=vec3(0.);float tl=1e9,A=0.;for(int i=0;i<5;i++)tl=min(tl,cap(ro,rd,uLa[i].xyz,uLb[i].xyz,uLa[i].w*.98));
for(int i=0;i<8;i++){vec4 f=F[i];vec3 g=W[i];vec2 n=normalize(ro.xy-f.xy);float dn=dot(rd.xy,n);if(dn>-1e-3)continue;float t=dot(f.xy-ro.xy,n)/dn;if(t<=0.||t>tl)continue;vec3 p=ro+rd*t;float fp=log2(max(t*uPx*256.,1e-4))+.6,z=p.z-f.z,tm=uT*g.z,li=textureLod(uNz,vec2(g.y,uT*.17*g.z),0.).x+textureLod(uNz,vec2(uT*.31*g.z,g.y+.4),0.).y,h=z/(f.w*(.30+.72*li));if(h<-.05||h>1.3)continue;
float u=dot(p.xy-f.xy,vec2(-n.y,n.x)),H=max(h,0.);vec4 a=textureLod(uNz,vec2(g.y*3.+u*.50,z*.80-tm*.58),max(fp-.3,0.)),b=textureLod(uNz,vec2(u*1.7+g.y*5.,z*1.35-tm*1.10),max(fp+.6,0.)),d=textureLod(uNz,vec2(u*3.6-g.y*2.,z*2.2-tm*1.75),max(fp+1.5,0.));
// it wanders more the higher it gets, narrows, and tears into wisps at the top
u+=((a.x-.5)*.62*pow(H,1.2)+(b.y-.5)*.20*sqrt(H))*f.w*2.6;float w=g.x*mix(.55,1.,ss(0.,.20,H))*pow(max(1.-H*.90,0.),.60),r=abs(u)/max(w,.004)+(d.x-.5)*2.1*H+(b.z-.5)*.9*H,
e=ss(1.06,.78,r),sh=mix(.30,1.,ss(.15,.88,r)),br=ss(1.10,.60,H+(b.w-.5)*2.2*H+(a.y-.5)*1.4),ho=mix(.12,1.,ss(-.16,.14,(d.z-.5)*1.4+(b.x-.5)*1.6+.46*(1.-H)-.02)),q=e*sh*br*ho*ss(-.04,.06,h);if(q<.003)continue;
float k=q*(1.30-.75*H);vec3 e_=mix(vec3(1.,.150,.010),vec3(1.,.360,.052),ss(.05,.50,k));e_=mix(e_,vec3(1.,.60,.20),ss(.45,1.10,k));c+=e_*q*(1.35+2.3*k)*(1.-A*.55);c+=vec3(.05,.11,.50)*q*ss(.13,.0,h)*.35;A+=(1.-A)*q*.42;}
if(A<.002)discard;o0=vec4(c*uFi,A*.62);}` });
  const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 4; o.userData.noShadow = 1; return o;
}
