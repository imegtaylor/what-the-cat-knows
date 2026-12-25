// The film's modelling code asks for surfaces and lamps by these names; here they are the page's own.
import * as T from 'three';
import { G, mat as M, pass, COMMON as C, u } from './gfx.js';
export const U = G, mat = M, COMMON = { NOISE: C, LIGHT: '' }, FROM = u(new T.Vector3()), EYE = ''; export { pass };
export const white = null;
/** strings of small lights: kept as numbers here, drawn by sprites.js */
export class Lights { constructor(P, Cc, o = {}) { this.P = P; this.C = Cc; this.o = o; this.M = new T.Matrix4(); this.iP = { array: new Float32Array(P.flat()), needsUpdate: false }; } }
