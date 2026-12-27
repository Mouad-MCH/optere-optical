"use client";

import { Environment, Lightformer } from "@react-three/drei";

/**
 * Studio light from Midnight: a dark room with bright cards around the glasses.
 * Metal needs dark surroundings to read as metal; the cards give the long highlights.
 * Used by /studio (and the hero still images) and by The Lab.
 */
const cards: [w: number, h: number, pos: [number, number, number], color: string, intensity: number][] = [
  [15, 4, [0, 13, -2], "#ffffff", 9],
  [2.5, 14, [-13, 4, 5], "#eaf3ff", 12],
  [1.6, 12, [12, 3, 8], "#ffe6cc", 10],
  [9, 1.2, [3, 6, 13], "#ffffff", 7],
  [14, 3, [-2, 3, -14], "#cfe4ff", 5],
  [1, 9, [5, 1, 13], "#ffffff", 4],
  [16, 9, [-4, -3, 16], "#b9cbe0", 0.55],
  [3, 8, [-7, 2, 12], "#ffffff", 3.5],
  [8, 8, [0, -12, 4], "#8094b0", 0.35],
];

export function StudioLight() {
  return (
    <Environment resolution={512} frames={1}>
      <color attach="background" args={[0.035, 0.04, 0.05]} />
      {cards.map(([w, h, pos, color, intensity], i) => (
        <Lightformer key={i} form="rect" scale={[w, h, 1]} position={pos} color={color} intensity={intensity} target={[0, 0, 0]} />
      ))}
    </Environment>
  );
}
