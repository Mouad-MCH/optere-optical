// Midnight: metal sunglasses with side shields, spring hinges and knurled screws.
// Ported from "Midnight sunglasses.html". Units: centimetres. The numbers are the original's.
import * as THREE from "three";
import { ModelBuilder, type Model } from "../model";
import {
  bar, box2, box3, coil, knurl, lensGeo, lensSdf, mesh, planarUV, poly, slab, smax, smin, sweep,
  type LensShape, type P2,
} from "../sdf";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const CX = 3.15; // lens centre
const WRAP = 0.012; // face curve
const LENS: LensShape = {
  poly: [[-1.75, 1.05], [1.8, 1.25], [1.72, -0.45], [1.05, -1.2], [-1, -1.25], [-1.6, -0.6]],
  round: 0.7,
};
const SIDE: P2[] = [[-0.45, 1.5], [-1.55, 1.38], [-1.55, 0.3], [-0.45, -0.75]]; // side shield seen from the side: [z, y]

function frameSdf(X: number, y: number, z: number) {
  const x = Math.abs(X);
  z += WRAP * x * x;
  const l = lensSdf(LENS, x - CX, y);
  let d = l - 0.17;
  d = smin(d, box2(x, y - 1.5, 1.4, 0.1, 0.06), 0.18); // straight upper bridge
  d = smin(d, box2(x, y - (0.72 - 0.16 * x * x), 1, 0.085, 0.06), 0.15); // lower bridge
  d = slab(smax(d, -l, 0.04), z, 0.17, 0.075);
  d = smin(d, box3(x - 5.86, y - 1.1, z + 0.38, 0.13, 0.24, 0.56, 0.06), 0.12); // corner block to the hinge
  return d;
}

function shieldSdf(x: number, y: number, z: number) {
  let d = poly(SIDE, z, y) - 0.18;
  for (let i = 0; i < 4; i++)
    d = smax(d, -box2(z + 1.02 - (y - 0.2) * 0.25, y - (1.12 - i * 0.36), 0.36 - 0.03 * i, 0.075, 0.07), 0.03); // louvres
  return slab(d, x, 0.05, 0.03);
}

/** step: mesh resolution in cm (smaller = finer and slower) */
export function buildMidnight(step = 0.028): Model {
  const start = performance.now();
  const b = new ModelBuilder();

  const gFrame = b.anchor(b.part("Frame", [0, 1.5, 1.2]), CX + 1, 1.36, -WRAP * (CX + 1) ** 2);
  b.put(gFrame, mesh(frameSdf, [-6.3, -2.4, -1.5], [6.3, 2.3, 0.4], step), "frame");

  const shield = mesh(shieldSdf, [-0.12, -1.2, -1.95], [0.12, 1.95, -0.1], Math.min(step, 0.03));
  const HX = 5.86, HY = 1.1, HZ = -1.62;

  for (const s of [1, -1]) {
    const gl = b.anchor(b.part("Lenses", [s * 0.45, 1.1, 3.7]), s * (CX + 0.4), 0.1, -WRAP * CX * CX);
    b.put(gl, lensGeo(LENS, s, CX, WRAP), "lens");

    // nose pads on little wire arms
    const gp = b.anchor(b.part("Nose pads", [0, 0.9, -1.4]), s * 0.72, -0.5, -0.62);
    b.put(
      gp,
      sweep([V(s * 0.72, -0.25, -0.12), V(s * 0.6, -0.2, -0.5), V(s * 0.62, -0.36, -0.78), V(s * 0.76, -0.46, -0.68)], () => [0.032, 0.032], { n: 2, ring: 12, seg: 40, round: 0.03 }),
      "frame",
    );
    b.put(gp, new THREE.SphereGeometry(1, 40, 28).scale(0.09, 0.46, 0.24), "pad", [s * 0.72, -0.5, -0.62], [0.12, s * -0.5, s * 0.24]);

    // side shield with louvres
    const gs = b.anchor(b.at(b.part("Side shields", [s * 1.25, 1.2, -0.6]), s * 5.66, 0, -0.02), 0, 0.55, -1);
    b.put(gs, shield, "accent");

    // arm: twin rails around a spring, then a solid bar
    const A = b.fold(b.at(b.part("Arms", [s * 1.5, 1, -2.4]), s * HX, HY, HZ), s as 1 | -1);
    b.anchor(A, 0, 0, -6);
    const p = [V(0, 0, 0), V(0, 0, -4), V(0, -0.02, -7.2), V(-s * 0.05, -0.38, -9.4), V(-s * 0.16, -1.45, -11), V(-s * 0.3, -2.98, -12.3)];
    const run = (t0: number, t1: number, size: (t: number) => [number, number], o: Parameters<typeof sweep>[2] = {}) =>
      sweep(p, size, { n: 6, seg: 70, round: 0.05, ring: 48, t0, t1, ...o });
    for (const k of [1, -1]) b.put(A, bar(0.17, 0.1, 4.5, 0.03), "arm", [0, k * 0.23, -2.35]);
    b.put(A, bar(0.2, 0.56, 0.5, 0.05), "arm", [0, 0, -0.22]);
    b.put(A, run(0.325, 0.6, (t) => [0.1 - 0.045 * t, 0.28 - 0.13 * t]), "arm");
    b.put(A, run(0.58, 0.9, () => [0.035, 0.1], { round: 0.03 }), "steel");
    b.put(A, new THREE.CylinderGeometry(0.035, 0.035, 4.2, 16).rotateX(Math.PI / 2), "steel", [0, 0, -2.4]);
    const sp = b.anchor(b.part("Spring hinge", [s * 0.9, 0.9, 0], A), 0, 0, -2.4);
    b.put(sp, coil(0.115, 0.03, -0.5, -4.35, 38), "steel");

    // hinge barrel with grooved caps
    b.put(A, new THREE.CylinderGeometry(0.13, 0.13, 0.5, 40), "arm", [0, 0, 0.1]);
    for (const k of [1, -1]) {
      const sc = b.anchor(b.part("Screws", [0, k * 1.1, 0], A), 0, k * 0.45, 0.1);
      b.put(sc, knurl(0.2, 0.22), "steel", [0, k * 0.38, 0.1]);
      b.put(sc, new THREE.CylinderGeometry(0.06, 0.06, 0.5, 20), "steel", [0, k * 0.12, 0.1]);
    }
    const T = b.anchor(b.part("Tips", [0, 0.2, -2.4], A), -s * 0.2, -2.2, -11.6);
    b.put(T, planarUV(run(0.55, 1, (t) => [0.13 + 0.05 * Math.sin(t * 2.6), 0.21 + 0.08 * Math.sin(t * 2.4)], { n: 2.7, round: 0.12 }), "zy"), "tip");
  }

  return b.done(0.1, 0.4, start);
}
