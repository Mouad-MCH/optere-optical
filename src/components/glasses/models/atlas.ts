// Atlas: round, thin metal. Units: scene units (the front is about 1.3 wide).
import * as THREE from "three";
import { ModelBuilder, type Model } from "../model";
import { sweep } from "../sdf";

type P = [number, number];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const A = 0.25; // lens radius
const BRIDGE = 0.2; // gap between the lenses
const RIM = 0.013; // wire radius

function circle(segments = 128): P[] {
  const pts: P[] = [];
  for (let i = 0; i < segments; i++) {
    const t = (i / segments) * Math.PI * 2;
    pts.push([A * Math.cos(t), A * Math.sin(t)]);
  }
  return pts;
}

/** Move every point of a closed counter-clockwise outline outwards by d (negative = inwards). */
function offsetOutline(pts: P[], d: number): P[] {
  const len = pts.length;
  return pts.map(([x, y], i) => {
    const [px, py] = pts[(i - 1 + len) % len];
    const [nx, ny] = pts[(i + 1) % len];
    const tx = nx - px, ty = ny - py, l = Math.hypot(tx, ty) || 1;
    return [x + (ty / l) * d, y + (-tx / l) * d];
  });
}

/** Point on the outline closest to height y, on the inner (x<0) or outer (x>0) side. */
function edgeAt(pts: P[], y: number, side: "inner" | "outer"): P {
  let best: P = pts[0], bestD = Infinity;
  for (const p of pts) {
    if (side === "inner" ? p[0] >= 0 : p[0] <= 0) continue;
    const d = Math.abs(p[1] - y);
    if (d < bestD) [bestD, best] = [d, p];
  }
  return best;
}

const mirror = (pts: P[]): P[] => pts.map(([x, y]) => [-x, y] as P).reverse();

export function buildAtlas(): Model {
  const start = performance.now();
  const b = new ModelBuilder();
  const cx = BRIDGE / 2 + A;
  const pts = circle();
  const wire = offsetOutline(pts, RIM); // centre line of the rim wire

  // ---------- front: 2 rims, bridge and brow bar ----------
  const front = b.anchor(b.part("Frame", [0, 0, 0]), cx + A * 0.72, A * 0.72, 0);
  for (const side of [1, -1]) {
    const curve = new THREE.CatmullRomCurve3(wire.map(([x, y]) => V(side * (x + cx), y, 0)), true, "centripetal");
    b.put(front, new THREE.TubeGeometry(curve, 260, RIM, 10, true), "frame");
  }
  const yb = A * 0.28;
  const xe = cx + edgeAt(wire, yb, "inner")[0];
  const arch = new THREE.QuadraticBezierCurve3(V(-xe, yb, 0), V(0, yb + 0.075, 0.01), V(xe, yb, 0)).getPoints(12);
  b.put(front, sweep(arch, () => [RIM * 1.05, RIM * 1.05], { n: 2, ring: 12, seg: 40, round: RIM }), "frame");
  // brow bar: its ends sit exactly on the rim wire, so nothing pokes through
  const yt = A * 0.8;
  const xt = cx + edgeAt(wire, yt, "inner")[0];
  b.put(front, sweep([V(-xt, yt, 0), V(0, yt + 0.012, 0.008), V(xt, yt, 0)], () => [RIM * 0.8, RIM * 0.8], { n: 2, ring: 12, seg: 40, round: RIM * 0.8 }), "frame");

  // ---------- lenses: slightly curved ----------
  const lenses = b.anchor(b.part("Lenses", [0, 0.06, 0.32]), cx + 0.1, -0.1, -0.01);
  const lensPts = offsetOutline(pts, RIM * 0.5);
  for (const side of [1, -1]) {
    const shape = new THREE.Shape((side === 1 ? lensPts : mirror(lensPts)).map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ShapeGeometry(shape);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, -0.22 * (pos.getX(i) ** 2 + pos.getY(i) ** 2));
    g.computeVertexNormals();
    g.translate(side * cx, 0, 0);
    b.put(lenses, g, "lens");
  }

  // ---------- hinges + screws ----------
  const hinges = b.part("Hinges", [0, 0.22, -0.05]);
  const yh = A * 0.42;
  const xo = cx + edgeAt(pts, yh, "outer")[0] + RIM;
  const hingeX = xo + 0.04, hingeZ = -0.03, hingeH = 0.045;
  b.anchor(hinges, hingeX, yh, hingeZ);
  for (const side of [1, -1]) {
    b.put(hinges, new THREE.BoxGeometry(0.034, hingeH, 0.07), "frame", [side * hingeX, yh, hingeZ]);
    b.put(hinges, new THREE.BoxGeometry(0.06, 0.03, 0.026), "frame", [side * (xo + 0.015), yh, -0.005]);
    b.put(hinges, new THREE.CylinderGeometry(0.009, 0.009, hingeH + 0.02, 12), "steel", [side * hingeX, yh, hingeZ]);
    b.put(hinges, new THREE.CylinderGeometry(0.016, 0.016, 0.008, 16), "steel", [side * hingeX, yh + hingeH / 2 + 0.01, hingeZ]);
  }

  // ---------- arms: wire with a closed, rounded black tip ----------
  const path = new THREE.SplineCurve([
    new THREE.Vector2(0, 0), new THREE.Vector2(0.5, 0.004), new THREE.Vector2(1.0, -0.012),
    new THREE.Vector2(1.2, -0.075), new THREE.Vector2(1.33, -0.2),
  ]);
  for (const side of [-1, 1] as const) {
    // the arm's home is its hinge, so it can fold there; its points are relative to the hinge
    const arm = b.fold(b.at(b.part("Arms", [side * 0.3, 0.04, -0.22]), side * hingeX, yh, hingeZ), side);
    const splay = side * 0.05;
    b.anchor(arm, splay * 0.7, -0.004, -0.78);
    const p = path.getSpacedPoints(16).map((q) => V(q.x * splay, q.y, -0.035 - q.x));
    b.put(arm, sweep(p, () => [0.011, 0.011], { n: 2, ring: 10, seg: 120, round: 0.011 }), "frame");
    b.put(arm, sweep(p, () => [0.02, 0.02], { n: 2, ring: 14, seg: 60, round: 0.02, t0: 0.66, t1: 1 }), "tip");
  }

  // ---------- nose pads on little wire arms ----------
  const pads = b.part("Nose pads", [0, -0.26, 0.14]);
  const yp = -A * 0.2;
  const padEdge = edgeAt(pts, yp, "inner");
  const xp = cx + padEdge[0] + 0.03;
  b.anchor(pads, xp, yp, -0.075);
  for (const side of [1, -1]) {
    const pad = new THREE.SphereGeometry(1, 18, 12);
    pad.scale(0.026, 0.046, 0.012);
    pad.rotateY(side * 0.55);
    b.put(pads, pad, "pad", [side * xp, yp, -0.075]);
    // a smooth curve from the rim to the pad (control point, not a point the wire passes through)
    const p = new THREE.QuadraticBezierCurve3(V(side * (cx + padEdge[0] - RIM * 0.5), yp + 0.06, -0.005), V(side * (xp + 0.01), yp + 0.05, -0.04), V(side * xp, yp, -0.068)).getPoints(10);
    b.put(pads, sweep(p, () => [0.005, 0.005], { n: 2, ring: 8, seg: 16, round: 0.005 }), "frame");
  }

  return b.done(1, 0.05, start);
}
