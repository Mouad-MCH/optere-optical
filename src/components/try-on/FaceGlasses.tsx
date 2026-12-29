"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Glasses } from "@/components/glasses/Glasses";
import type { FrameId } from "@/components/glasses/frames";
import type { Model } from "@/components/glasses/model";
import type { Pose } from "./pose";

/**
 * How the glasses sit on a face, in the head's space (origin between the pupils, 1 = face width,
 * see pose.ts). Tune here if every frame sits too high, too wide or too far forward.
 */
export const FIT = {
  /** width of the front, against the face width measured by the ears */
  width: 0.98,
  /** the lens centres sit this far below the pupils */
  drop: 0.025,
  /** the front sits this far in front of the eyes (about 1 cm) */
  forward: 0.07,
};

/**
 * The invisible head that hides whatever is behind it (the far arm on a turned head).
 * A squarish egg a little narrower than the arms (so the near arm stays visible), with its front
 * just behind the lenses. Square-ish, not round: a round egg curves back too soon at the cheeks
 * and lets the far arm show through the lens.
 */
const HEAD = { radius: [0.45, 0.62, 0.58] as const, centre: [0, 0.08, -0.56] as const, squareness: 0.55 };

/** A unit sphere pushed towards a box in x and z (a superellipsoid): |v|^squareness, keeping the sign. */
function headGeometry(): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, 48, 32);
  const p = g.attributes.position;
  const push = (n: number) => Math.sign(n) * Math.abs(n) ** HEAD.squareness;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, push(p.getX(i)), p.getY(i), push(p.getZ(i)));
  g.computeVertexNormals();
  return g;
}

/** The front's box (everything but the arms and what they carry), in scene units. */
function frontBox(model: Model): THREE.Box3 {
  const box = new THREE.Box3();
  const one = new THREE.Box3();
  const onArm = (i: number): boolean => {
    const p = model.parts[i];
    return !!p.fold || (p.parent !== null && onArm(p.parent));
  };
  const home = (i: number, out: THREE.Vector3): THREE.Vector3 => {
    const p = model.parts[i];
    out.x += p.home[0];
    out.y += p.home[1];
    out.z += p.home[2];
    return p.parent === null ? out : home(p.parent, out);
  };
  model.parts.forEach((p, i) => {
    if (onArm(i)) return;
    const at = home(i, new THREE.Vector3());
    for (const m of p.meshes) {
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      one.copy(m.geometry.boundingBox!);
      if (m.position) one.translate(new THREE.Vector3(...m.position));
      box.union(one.translate(at));
    }
  });
  return box.isEmpty() ? box : new THREE.Box3(box.min.multiplyScalar(model.scale), box.max.multiplyScalar(model.scale));
}

interface Props {
  frame: FrameId;
  colour: string;
  /** the size slider: 1 = the automatic fit, scaled around the point between the eyes */
  size: number;
  /** written by the tracker every video frame; null = no face */
  pose: { current: Pose | null };
}

/** The glasses placed on the tracked face, with the invisible head behind them. */
export function FaceGlasses({ frame, colour, size, pose }: Props) {
  const head = useRef<THREE.Group>(null);
  const headShape = useMemo(() => headGeometry(), []);
  useEffect(() => () => headShape.dispose(), [headShape]);
  const [fit, setFit] = useState<{ frame: FrameId; scale: number; position: [number, number, number] } | null>(null);

  const onReady = useCallback(
    (model: Model) => {
      const box = frontBox(model);
      const size = box.getSize(new THREE.Vector3());
      const centre = box.getCenter(new THREE.Vector3());
      const k = FIT.width / size.x;
      setFit({ frame, scale: k, position: [-centre.x * k, -centre.y * k - FIT.drop, FIT.forward - box.max.z * k] });
    },
    [frame],
  );

  useFrame(() => {
    const g = head.current;
    if (!g) return;
    const p = pose.current;
    g.visible = !!p && fit?.frame === frame;
    if (!p) return;
    g.position.copy(p.position);
    g.quaternion.copy(p.quaternion);
    g.scale.setScalar(p.scale);
  });

  const placed = fit?.frame === frame ? fit : null;
  return (
    <group ref={head} visible={false}>
      <mesh position={HEAD.centre} scale={HEAD.radius} geometry={headShape} renderOrder={-1}>
        <meshBasicMaterial colorWrite={false} />
      </mesh>
      <group scale={size}>
        <group position={placed?.position} scale={placed?.scale ?? 1}>
          <Glasses frame={frame} colour={colour} instant onReady={onReady} />
        </group>
      </group>
    </group>
  );
}
