import { mat } from './engine.js';
export const OD = {};
export const glassO = (c, ro = .035) => mat({ surf: `s.alb=vec3(${c});s.me=.96;s.ro=${ro.toFixed(3)};s.coat=.8;` });
