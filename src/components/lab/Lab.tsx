"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type PointerEvent } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { frames } from "@/components/glasses/frames";
import { site } from "@/content/site";
import { onIntroDone } from "@/lib/intro";
import { useSelection } from "@/lib/selection";
import { labelIndex, phase, type LabShared } from "./timeline";
import styles from "./lab.module.css";

gsap.registerPlugin(useGSAP, ScrollTrigger);

// Three.js only downloads when the scene mounts (after the first scroll), never with the first screen.
const LabScene = dynamic(() => import("./LabScene"), { ssr: false });

type Mode = "pending" | "live" | "still";

/** live 3D, or the still picture for reduced motion, Save-Data, no WebGL or a low-memory device */
let detected: Mode | null = null;
function detectMode(): Mode {
  if (detected) return detected;
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  let webgl = false;
  try {
    webgl = !!document.createElement("canvas").getContext("webgl2");
  } catch {}
  const still =
    matchMedia("(prefers-reduced-motion: reduce)").matches || !!nav.connection?.saveData || !webgl || (nav.deviceMemory ?? 8) < 4;
  detected = still ? "still" : "live";
  return detected;
}
const noSubscribe = () => () => {};

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * The Lab: a pinned section where the frame picked in the hero comes apart as you scroll,
 * its parts are labelled one by one, it turns once, closes and folds its arms.
 */
export function Lab() {
  const { frame, colour } = useSelection();
  const mode = useSyncExternalStore(noSubscribe, detectMode, () => "pending" as Mode);
  const labels = site.lab.parts[frame];
  const info = frames[frame];
  const colourName = info.colours.find((c) => c.id === colour)?.name ?? "";

  const root = useRef<HTMLElement>(null);
  const shared = useRef<LabShared>({
    progress: 0,
    drag: { active: false, yaw: 0, startX: 0, startYaw: 0 },
    stage: null,
    box: null,
    lines: null,
    line: null,
    dot: null,
  });

  const [armed, setArmed] = useState(false); // the visitor has started scrolling
  const [near, setNear] = useState(false); // within a screen of the section
  const [visible, setVisible] = useState(false); // on screen: the 3D renders only then
  const [readyFrame, setReadyFrame] = useState<string | null>(null);
  const [idx, setIdx] = useState(-1);
  const [end, setEnd] = useState(false);
  const [started, setStarted] = useState(false); // the parts have started coming apart

  // Arm on the first scroll after the intro (or a link straight to #lab). The hero is exactly
  // one screen tall, so without this the 3D would load with the first screen.
  useEffect(() => {
    if (mode !== "live") return;
    let off = () => {};
    const unsub = onIntroDone(() => {
      if (window.scrollY > 0 || location.hash === "#lab") return setArmed(true);
      const go = () => setArmed(true);
      window.addEventListener("scroll", go, { once: true, passive: true });
      window.addEventListener("hashchange", go, { once: true });
      off = () => {
        window.removeEventListener("scroll", go);
        window.removeEventListener("hashchange", go);
      };
    });
    return () => {
      unsub();
      off();
    };
  }, [mode]);

  useEffect(() => {
    if (mode !== "live") return;
    const el = root.current!;
    const nearIo = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "100% 0px" });
    const seenIo = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    nearIo.observe(el);
    seenIo.observe(el);
    return () => {
      nearIo.disconnect();
      seenIo.disconnect();
    };
  }, [mode]);

  // Scroll progress through the pinned part (the stage itself is CSS position: sticky)
  useGSAP(
    () => {
      if (mode !== "live") return;
      ScrollTrigger.create({
        trigger: root.current,
        start: "top top",
        end: "bottom bottom",
        onUpdate(self) {
          shared.current.progress = self.progress;
          setIdx(labelIndex(self.progress, labels.length));
          setEnd(phase(self.progress).end);
          setStarted(self.progress > 0.04);
        },
      });
    },
    { scope: root, dependencies: [mode, labels.length], revertOnUpdate: true },
  );

  const onReady = useCallback(() => setReadyFrame(frame), [frame]);
  const ready = readyFrame === frame;
  const label = idx >= 0 ? labels[Math.min(idx, labels.length - 1)] : null;

  // Drag left/right to turn the glasses. Up/down stays page scroll (touch-action: pan-y).
  const onPointerDown = (e: PointerEvent) => {
    if ((e.target as HTMLElement).closest("a, button") || (e.pointerType === "mouse" && e.button !== 0)) return;
    const d = shared.current.drag;
    gsap.killTweensOf(d);
    Object.assign(d, { active: true, startX: e.clientX, startYaw: d.yaw });
  };
  const onPointerMove = (e: PointerEvent) => {
    const d = shared.current.drag;
    if (d.active) d.yaw = Math.max(-Math.PI, Math.min(Math.PI, d.startYaw + (e.clientX - d.startX) * 0.008));
  };
  // let go → ease back to the scroll pose, so the animation always lands where it should
  const release = () => {
    const d = shared.current.drag;
    if (!d.active) return;
    d.active = false;
    gsap.to(d, { yaw: 0, duration: 1.1, ease: "power3.out" });
  };

  return (
    <section id="lab" ref={root} className={styles.lab} data-mode={mode} aria-labelledby="lab-title">
      <div
        className={styles.stage}
        ref={(el) => void (shared.current.stage = el)}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={release}
        onPointerCancel={release}
        onPointerLeave={release}
      >
        <div className={styles.glow} aria-hidden />

        {/* until the 3D is built, the same frame as a picture */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={styles.poster} data-hidden={ready} src={`/hero/${frame}-${colour}.webp`} alt="" loading="lazy" width={1600} height={1000} />

        {mode === "live" && armed && near && (
          <div className={styles.canvas}>
            <LabScene frame={frame} colour={colour} parts={labels.map((l) => l.part)} shared={shared} active={visible} onReady={onReady} />
          </div>
        )}

        <header className={styles.head} data-hide={end}>
          <p className={styles.kicker}>{site.lab.kicker}</p>
          <h2 id="lab-title" className={styles.title}>
            {site.lab.title}
          </h2>
          <p className={styles.intro} data-hide={started}>
            {site.lab.intro}
          </p>
        </header>

        <svg className={styles.lines} ref={(el) => void (shared.current.lines = el)} aria-hidden>
          <line ref={(el) => void (shared.current.line = el)} />
          <circle ref={(el) => void (shared.current.dot = el)} r={4} />
        </svg>

        <div className={styles.callout} ref={(el) => void (shared.current.box = el)} data-show={!!label && ready} aria-live="polite">
          {label && (
            <>
              <p className={styles.count}>
                <b>{pad(idx + 1)}</b> / {pad(labels.length)}
              </p>
              <p className={styles.partTitle}>{label.title}</p>
              <p className={styles.note}>{label.note}</p>
            </>
          )}
        </div>

        <p className={styles.hint} data-hide={started}>
          {site.lab.hint}
        </p>

        <a href="#frames" className={styles.cta} data-show={end}>
          {site.lab.cta}
        </a>
      </div>

      {/* still version: reduced motion, Save-Data, no WebGL or a low-memory device */}
      <div className={styles.still}>
        <header className={styles.stillHead}>
          <p className={styles.kicker}>{site.lab.kicker}</p>
          <p className={styles.title}>{site.lab.title}</p>
          <p className={styles.intro}>{site.lab.intro}</p>
        </header>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/lab/${frame}-${colour}.webp`} alt={`${info.name} in ${colourName}, taken apart`} loading="lazy" width={1600} height={1000} />
        <ol className={styles.list}>
          {labels.map((l, i) => (
            <li key={l.part}>
              <span className={styles.count}>{pad(i + 1)}</span>
              <span>
                <b>{l.title}</b> {l.note}
              </span>
            </li>
          ))}
        </ol>
        <a href="#frames" className={styles.stillCta}>
          {site.lab.cta}
        </a>
      </div>
    </section>
  );
}
