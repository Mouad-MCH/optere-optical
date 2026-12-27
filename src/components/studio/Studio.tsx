"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Center, ContactShadows, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { Glasses } from "@/components/glasses/Glasses";
import { StudioLight } from "@/components/glasses/StudioLight";
import { allShots, frameIds, frames, type FrameId } from "@/components/glasses/frames";
import type { Model } from "@/components/glasses/model";
import styles from "./studio.module.css";

declare global {
  interface Window {
    __shotReady?: boolean;
    __capture?: (quality: number) => string;
    __buildMs?: number;
  }
}

/** In shot mode: tell the capture script when the picture is ready, and how to grab it. */
function ShotSignal({ ready, onSettled }: { ready: boolean; onSettled: () => void }) {
  const gl = useThree((s) => s.gl);
  const frameCount = useRef(0);
  useEffect(() => {
    // rendered at 2× and scaled down here, for clean edges
    window.__capture = (q) => {
      const out = document.createElement("canvas");
      out.width = gl.domElement.width / 2;
      out.height = gl.domElement.height / 2;
      const ctx = out.getContext("2d")!;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(gl.domElement, 0, 0, out.width, out.height);
      return out.toDataURL("image/webp", q);
    };
  }, [gl]);
  useFrame(() => {
    if (!ready) return;
    frameCount.current += 1;
    // a few frames in, the parts sit where they belong (taken apart for The Lab): centre on that
    if (frameCount.current === 4) onSettled();
    if (frameCount.current === 30) window.__shotReady = true;
  });
  return null;
}

/** ?shot=atlas-silver renders a hero still; add &explode=1 for The Lab still (all parts apart) */
function parseShot(): { frame: FrameId; colour: string; explode: number; front: boolean } | null {
  const q = new URLSearchParams(window.location.search);
  const shot = allShots.find((s) => s.id === q.get("shot"));
  return shot ? { ...shot, explode: Number(q.get("explode") ?? 0), front: q.get("front") === "1" } : null;
}

export default function Studio() {
  const [shot] = useState(parseShot);
  const [frame, setFrame] = useState<FrameId>(shot?.frame ?? "midnight");
  const [colour, setColour] = useState(shot?.colour ?? frames.midnight.colours[0].id);
  const [explode, setExplode] = useState(0);
  const [spin, setSpin] = useState(true);
  const [ready, setReady] = useState<FrameId | null>(null);
  const [settled, setSettled] = useState(false);
  const onSettled = useCallback(() => setSettled(true), []);

  const onReady = useCallback(
    (model: Model) => {
      window.__buildMs = model.buildMs;
      setReady(frame);
    },
    [frame],
  );

  const pickFrame = (f: FrameId) => {
    setFrame(f);
    setColour(frames[f].colours[0].id);
  };
  const loading = ready !== frame;

  return (
    <div className={shot ? styles.shot : styles.studio}>
      <Canvas
        className={styles.canvas}
        dpr={shot ? 2 : [1, 2]}
        camera={{ position: shot ? [0, shot.front ? 0 : 0.3, 4] : [1.5, 0.75, 4.6], fov: shot ? 24 : 30 }}
        gl={{ alpha: true, antialias: true, preserveDrawingBuffer: !!shot, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.1 }}
        shadows
      >
        <StudioLight />
        <directionalLight position={[-9, 13, -9]} intensity={2.2} />
        <directionalLight position={[3, 4, 6]} intensity={0.6} />

        {shot ? (
          // still image: a gentle three-quarter view (or straight on with ?front=1), centred on the whole pair
          <Center cacheKey={loading ? 0 : settled ? 2 : 1}>
            <Glasses frame={frame} colour={colour} explode={shot.explode} instant quality="fine" rotation={shot.front ? [0, 0, 0] : [0.1, -0.42, 0]} onReady={onReady} />
          </Center>
        ) : (
          <Glasses frame={frame} colour={colour} explode={explode} position={[0, 0.05, 0.6]} onReady={onReady} />
        )}

        {!shot?.front && <ContactShadows position={[0, -0.42, 0]} opacity={0.32} scale={5} blur={2.6} far={1.2} />}

        {shot ? (
          <ShotSignal ready={!loading} onSettled={onSettled} />
        ) : (
          <OrbitControls makeDefault autoRotate={spin} autoRotateSpeed={1.2} enablePan={false} minDistance={1.6} maxDistance={7} />
        )}
      </Canvas>

      {!shot && loading && <p className={styles.loading}>Building {frames[frame].name}…</p>}

      {!shot && (
        <aside className={styles.panel}>
          <p className={styles.kicker}>Studio · test page</p>
          <h1 className={styles.name}>{frames[frame].name}</h1>
          <p className={styles.shape}>{frames[frame].shape}</p>

          <div className={styles.row}>
            {frameIds.map((f) => (
              <button key={f} className={styles.pill} aria-pressed={f === frame} onClick={() => pickFrame(f)}>
                {frames[f].name}
              </button>
            ))}
          </div>

          <div className={styles.row}>
            {frames[frame].colours.map((c) => (
              <button
                key={c.id}
                className={styles.dot}
                style={{ background: c.swatch2 ? `linear-gradient(135deg, ${c.swatch} 50%, ${c.swatch2} 50%)` : c.swatch }}
                aria-pressed={c.id === colour}
                aria-label={c.name}
                title={c.name}
                onClick={() => setColour(c.id)}
              />
            ))}
          </div>

          <label className={styles.slider}>
            <span>Take apart</span>
            <input type="range" min={0} max={1} step={0.01} value={explode} onChange={(e) => setExplode(Number(e.target.value))} />
          </label>

          <label className={styles.check}>
            <input type="checkbox" checked={spin} onChange={(e) => setSpin(e.target.checked)} />
            Turn slowly
          </label>
        </aside>
      )}
    </div>
  );
}
