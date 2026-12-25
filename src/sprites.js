// Small lights: a bright middle, a soft edge, never smaller than the screen can show.
import * as T from 'three';
import { G, u, COMMON } from './gfx.js';
const quad = new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]);
/** P: [x,y,z,radius], C: [r,g,b,phase] ; flip draws them upside down below z=0, as a polished floor would */
export class Sprites {
  constructor(P, C, { twinkle = .08, glow = u(1), wake = 'float wake(vec3 p){return 1.;}', uni = {}, halo = 3.2, flip = false, order = 6, max = 36, fade = '' } = {}) {
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(quad, 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.iP = new T.InstancedBufferAttribute(new Float32Array(P.flat()), 4); this.iC = new T.InstancedBufferAttribute(new Float32Array(C.flat()), 4); g.setAttribute('iP', this.iP); g.setAttribute('iC', this.iC); g.instanceCount = P.length; this.glow = glow;
    this.m = new T.ShaderMaterial({ glslVersion: T.GLSL3, transparent: !flip, depthWrite: false, depthTest: !flip, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, uniforms: { ...G, uGlow: glow, uTw: u(twinkle), uHa: u(halo), ...uni },
      vertexShader: `in vec4 iP,iC;out vec2 vQ;out vec3 vC;uniform float uT,uPx,uGlow,uTw,uHa;uniform vec3 uEye;${COMMON}${wake}
void main(){vec4 w=modelMatrix*vec4(iP.xyz,1.);float R=iP.w*length(modelMatrix[0].xyz),I=wake(iP.xyz)*uGlow*(1.+uTw*sin(uT*(1.5+iC.w)+iC.w*41.));${flip ? 'vec3 rd=vec3(w.xy,-w.z)-uEye;float k_=uEye.z/max(uEye.z+w.z,.001);vec3 hp=uEye+rd*k_;w.z=-w.z;float cs=abs(normalize(rd).z);I*=.42*pow(1.-cs,4.5)*(1.-ss(.16,.42,cs));R*=2.6;' : ''}
float d=distance(w.xyz,uEye),mn=uPx*d*1.15,r=max(R,mn);I*=min(1.,(R*R)/(mn*mn)*1.6+.12);${fade}vC=iC.rgb*I;vQ=position.xy;if(I<1e-4){gl_Position=vec4(2.,2.,2.,1.);return;}vec4 c=viewMatrix*w;float q=r*uHa*${flip ? '1.7' : '1.'};c.xy+=position.xy*q*${flip ? 'vec2(1.,3.0)' : '1.'};gl_Position=projectionMatrix*c;}`,
      fragmentShader: `precision highp float;in vec2 vQ;in vec3 vC;layout(location=0) out vec4 o0;uniform float uHa;void main(){float l=length(vQ);if(l>1.)discard;float x=l*uHa,c=exp(-x*x*1.6)+.055*pow(1.-l,2.);${flip ? 'c=.050*pow(1.-l,1.6);' : ''}vec3 q=vC*c;q*=min(1.,${max.toFixed(1)}/max(max(q.r,max(q.g,q.b)),1e-3));o0=vec4(q,0.);}` });
    this.o = new T.Mesh(g, this.m); this.o.frustumCulled = false; this.o.renderOrder = flip ? -19 : order;
  }
}
/** dust that hangs in the light: specks that go round with whoever is looking, each drifting its own way, seen only where a lamp catches it and best of all against the lamp */
export class Motes {
  constructor({ n = 150, box = 2.6, k = .09, size = .0011, fall = .010, tint = [1, .93, .84], order = 7 } = {}) {
    const g = new T.InstancedBufferGeometry(), a = new Float32Array(4 * n); let s = 7; for (let i = 0; i < a.length; i++) { s = (s * 16807) % 2147483647; a[i] = s / 2147483647; } g.setAttribute('position', new T.BufferAttribute(quad, 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iS', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    this.on = u(1); this.m = new T.ShaderMaterial({ glslVersion: T.GLSL3, transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, uniforms: { ...G, uOn: this.on, uBox: u(box), uK: u(k), uR: u(size), uFl: u(fall), uTint: u(new T.Vector3(...tint)) },
      vertexShader: `in vec4 iS;out vec2 vQ;out vec3 vC;uniform float uT,uPx,uOn,uBox,uK,uR,uFl;uniform vec3 uEye,uTint,uKC[3];uniform vec4 uKL[3];${COMMON}
void main(){float w=iS.w;vec3 q=iS.xyz+vec3(.0041*sin(w*17.),.0041*cos(w*29.),-uFl*(.4+w)/uBox)*uT+.020*vec3(sin(uT*(.23+.2*w)+w*41.),cos(uT*(.19+.2*iS.x)+w*73.),sin(uT*(.27+.1*iS.y)+w*23.));vec3 P=uEye+(fract(q-uEye/uBox)-.5)*uBox,v=P-uEye;float d=length(v);v/=d;vec3 e=vec3(0.);for(int i=0;i<3;i++){vec3 l=uKL[i].xyz-P;float d2=dot(l,l),c=dot(v,l)/sqrt(d2);e+=uKC[i]/(d2+.12)*(.30+2.2*pow(max(c,0.),4.));}
float r0=uR*(.5+1.1*iS.x*iS.x),mn=uPx*d*1.1,r=max(r0,mn);vC=e*uTint*uK*uOn*(.4+iS.y)*(.72+.28*sin(uT*(1.1+w*2.)+w*57.))*min(1.,r0*r0/(mn*mn)*1.4+.10)*ss(.16,.40,d)*ss(.5*uBox,.34*uBox,d);vQ=position.xy;if(max(vC.r,vC.b)<2e-3){gl_Position=vec4(2.,2.,2.,1.);return;}vec4 c=viewMatrix*vec4(P,1.);c.xy+=position.xy*r*2.2;gl_Position=projectionMatrix*c;}`,
      fragmentShader: 'precision highp float;in vec2 vQ;in vec3 vC;layout(location=0) out vec4 o0;void main(){float l=length(vQ);if(l>1.)discard;o0=vec4(min(vC,vec3(9.))*exp(-l*l*4.2),0.);}' }); this.o = new T.Mesh(g, this.m); this.o.frustumCulled = false; this.o.renderOrder = order;
  }
}
