// Small lights: a bright middle, a soft edge, never smaller than the screen can show.
import * as T from 'three';
import { G, u, COMMON } from './gfx.js';
const quad = new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]);
/** P: [x,y,z,radius], C: [r,g,b,phase] ; flip draws them upside down below z=0, as a polished floor would */
export class Sprites {
  constructor(P, C, { twinkle = .08, glow = u(1), wake = 'float wake(vec3 p){return 1.;}', uni = {}, halo = 3.2, flip = false, order = 6, max = 24, fade = '' } = {}) {
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(quad, 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.iP = new T.InstancedBufferAttribute(new Float32Array(P.flat()), 4); this.iC = new T.InstancedBufferAttribute(new Float32Array(C.flat()), 4); g.setAttribute('iP', this.iP); g.setAttribute('iC', this.iC); g.instanceCount = P.length; this.glow = glow;
    this.m = new T.ShaderMaterial({ glslVersion: T.GLSL3, transparent: !flip, depthWrite: false, depthTest: !flip, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, uniforms: { ...G, uGlow: glow, uTw: u(twinkle), uHa: u(halo), ...uni },
      vertexShader: `in vec4 iP,iC;out vec2 vQ;out vec3 vC;uniform float uT,uPx,uGlow,uTw,uHa;uniform vec3 uEye;${COMMON}${wake}
void main(){vec4 w=modelMatrix*vec4(iP.xyz,1.);float R=iP.w*length(modelMatrix[0].xyz),I=wake(iP.xyz)*uGlow*(1.+uTw*sin(uT*(1.5+iC.w)+iC.w*41.));${flip ? 'vec3 rd=vec3(w.xy,-w.z)-uEye;float k_=uEye.z/max(uEye.z+w.z,.001);vec3 hp=uEye+rd*k_;w.z=-w.z;float cs=abs(normalize(rd).z);I*=.42*pow(1.-cs,4.5)*(1.-ss(.16,.42,cs));R*=2.6;' : ''}
float d=distance(w.xyz,uEye),mn=uPx*d*1.15,r=max(R,mn);I*=min(1.,(R*R)/(mn*mn)*1.6+.12);${fade}vC=iC.rgb*I;vQ=position.xy;if(I<1e-4){gl_Position=vec4(2.,2.,2.,1.);return;}vec4 c=viewMatrix*w;float q=r*uHa*${flip ? '1.7' : '1.'};c.xy+=position.xy*q*${flip ? 'vec2(1.,3.0)' : '1.'};gl_Position=projectionMatrix*c;}`,
      fragmentShader: `precision highp float;in vec2 vQ;in vec3 vC;layout(location=0) out vec4 o0;uniform float uHa;void main(){float l=length(vQ);if(l>1.)discard;float x=l*uHa,c=exp(-x*x*1.6)+.055*pow(1.-l,2.);${flip ? 'c=.050*pow(1.-l,1.6);' : ''}o0=vec4(min(vC*c,vec3(${max.toFixed(1)})),0.);}` });
    this.o = new T.Mesh(g, this.m); this.o.frustumCulled = false; this.o.renderOrder = flip ? -19 : order;
  }
}
