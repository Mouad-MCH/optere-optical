"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useFrame, type ThreeElements } from "@react-three/fiber";
import * as THREE from "three";
import { frames, type FrameId } from "./frames";
import { loadModel, type STEP } from "./loadModel";
import { createMaterials, disposeMaterials } from "./materials";
import type { Model } from "./model";

type Props = ThreeElements["group"] & {
  frame: FrameId;
  colour: string;
  /** 0 = closed, 1 = all parts apart (The Lab) */
  explode?: number;
  /** jump straight to `explode` instead of easing towards it (used for still images) */
  instant?: boolean;
  quality?: keyof typeof STEP;
  /** called once the model is built and on screen */
  onReady?: (model: Model) => void;
};

function useModel(id: FrameId, quality: keyof typeof STEP) {
  const [state, setState] = useState<{ key: string; model: Model } | null>(null);
  const key = `${id}:${quality}`;
  useEffect(() => {
    let alive = true;
    loadModel(id, quality).then((model) => {
      if (alive) setState({ key, model });
    });
    return () => {
      alive = false;
    };
  }, [id, quality, key]);
  return state?.key === key ? state.model : null;
}

const smooth = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/** One pair of glasses built entirely in code, made of separate parts that can come apart. */
export function Glasses({ frame, colour, explode = 0, instant = false, quality = "live", onReady, ...group }: Props) {
  const model = useModel(frame, quality);
  const info = frames[frame];
  const finish = info.colours.find((c) => c.id === colour) ?? info.colours[0];
  const materials = useMemo(() => createMaterials(finish), [finish]);
  useEffect(() => () => disposeMaterials(materials), [materials]);

  const partRefs = useRef<(THREE.Group | null)[]>([]);
  const lift = useRef<THREE.Group>(null);
  const current = useRef(instant ? explode : 0);

  useEffect(() => {
    if (model) onReady?.(model);
  }, [model, onReady]);

  useFrame((_, dt) => {
    if (!model) return;
    current.current = instant ? explode : THREE.MathUtils.damp(current.current, explode, 6, dt);
    const e = smooth(current.current);
    model.parts.forEach((p, i) => {
      partRefs.current[i]?.position.set(p.home[0] + p.offset[0] * e, p.home[1] + p.offset[1] * e, p.home[2] + p.offset[2] * e);
    });
    if (lift.current) lift.current.position.y = model.lift * model.scale * e;
  });

  if (!model) return null;

  const renderPart = (i: number): ReactNode => {
    const p = model.parts[i];
    return (
      <group key={i} name={p.name} position={p.home} ref={(g) => void (partRefs.current[i] = g)}>
        {p.meshes.map((m, j) => {
          const mat = materials[m.material];
          if (!mat) return null;
          if (Array.isArray(mat)) {
            // glass: back faces, then front faces
            return mat.map((one, k) => (
              <mesh key={`${j}-${k}`} geometry={m.geometry} material={one} position={m.position} rotation={m.rotation} renderOrder={k + 1} />
            ));
          }
          return <mesh key={j} geometry={m.geometry} material={mat} position={m.position} rotation={m.rotation} castShadow receiveShadow />;
        })}
        {model.parts.map((c, ci) => (c.parent === i ? renderPart(ci) : null))}
      </group>
    );
  };

  return (
    <group {...group}>
      <group ref={lift}>
        <group scale={model.scale}>{model.parts.map((p, i) => (p.parent === null ? renderPart(i) : null))}</group>
      </group>
    </group>
  );
}
