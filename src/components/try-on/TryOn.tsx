"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { frameIds, frames, type FrameId } from "@/components/glasses/frames";
import { site } from "@/content/site";
import type { StageStatus } from "./Stage";
import styles from "./tryon.module.css";

// Three.js and MediaPipe load only once the camera is on
const Stage = dynamic(() => import("./Stage"), { ssr: false });

/** the size slider, in % of the automatic fit */
const SIZE = { min: 85, max: 115 };

type CameraError =keyof typeof site.tryOnPage.errors;
type Phase = { at: "start" } | { at: "camera" } | { at: "on"; stream: MediaStream } | { at: "error"; error: CameraError };

/** ?frame=agdal&colour=olive picks the first frame; otherwise Atlas · Silver. */
function fromUrl(): { frame: FrameId; colour: string } {
  const q = new URLSearchParams(window.location.search);
  const frame = frameIds.find((f) => f === q.get("frame")) ?? frameIds[0];
  const colour = frames[frame].colours.find((c) => c.id === q.get("colour"))?.id ?? frames[frame].colours[0].id;
  return { frame, colour };
}

function cameraError(err: unknown): CameraError {
  const name = err instanceof DOMException ? err.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") return "denied";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "missing";
  if (name === "NotReadableError" || name === "AbortError") return "busy";
  return "failed";
}

/* Links back to the home page are plain <a> on purpose: a full load runs its head script and
   loader, and turns the camera off for sure. */
/* eslint-disable @next/next/no-html-link-for-pages */
export function TryOn() {
  const t = site.tryOnPage;
  const [pick, setPick] = useState<{ frame: FrameId; colour: string }>({ frame: frameIds[0], colour: frames[frameIds[0]].colours[0].id });
  const [phase, setPhase] = useState<Phase>({ at: "start" });
  const [stage, setStage] = useState<StageStatus>("tracker");
  /** glasses size in %, on top of the automatic fit */
  const [size, setSize] = useState(100);

  // the link's frame, read after the first render so the server and browser HTML match
  useEffect(() => {
    const p = fromUrl();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading the URL once, on load
    setPick((cur) => (cur.frame === p.frame && cur.colour === p.colour ? cur : p));
  }, []);

  // turn the camera off when leaving the page
  const stream = phase.at === "on" ? phase.stream : null;
  useEffect(() => () => stream?.getTracks().forEach((track) => track.stop()), [stream]);

  const openCamera = async () => {
    setPhase({ at: "camera" });
    setStage("tracker");
    if (!navigator.mediaDevices?.getUserMedia) return setPhase({ at: "error", error: "failed" });
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      setPhase({ at: "on", stream: s });
    } catch (err) {
      console.warn("[try-on] camera:", err);
      setPhase({ at: "error", error: cameraError(err) });
    }
  };

  // the tracker could not start: show the error, which also turns the camera off
  const onStage = (s: StageStatus) => (s === "failed" ? setPhase({ at: "error", error: "failed" }) : setStage(s));

  const frame = frames[pick.frame];
  const colour = frame.colours.find((c) => c.id === pick.colour) ?? frame.colours[0];
  const live = phase.at === "on" && stage === "live";
  const note =
    phase.at === "camera" ? t.status.camera
    : phase.at === "on" && stage === "tracker" ? t.status.tracker
    : phase.at === "on" && stage === "noFace" ? t.status.noFace
    : null;

  return (
    <main className={styles.page}>
      <header className={styles.top}>
        <a href="/" className={styles.logo} aria-label={`${site.name}, home`}>
          {t.back}
        </a>
        <span className={styles.topTitle}>{t.title}</span>
        <a href="/#book" className={styles.topLink}>
          {t.book}
        </a>
      </header>

      <section className={styles.screen} aria-label={t.title}>
        {phase.at === "on" && (
          <Stage stream={phase.stream} frame={pick.frame} colour={colour.id} size={size / 100} onStatus={onStage} />
        )}

        {phase.at === "start" && (
          <div className={styles.intro}>
            <h1 className={styles.heading}>
              {t.heading.before}
              <em className="accent">{t.heading.accent}</em>
              {t.heading.after}
            </h1>
            <p>{t.intro}</p>
            <button type="button" className={styles.primary} onClick={openCamera}>
              {t.openCamera}
            </button>
            <p className={styles.privacy}>{t.privacy}</p>
          </div>
        )}

        {phase.at === "error" && (
          <div className={styles.intro} role="alert">
            <p>{t.errors[phase.error]}</p>
            <div className={styles.actions}>
              <button type="button" className={styles.primary} onClick={openCamera}>
                {t.retry}
              </button>
              <a href="/#book" className={styles.textLink}>
                {t.book} →
              </a>
            </div>
          </div>
        )}

        {note && (
          <p className={styles.note} role="status">
            {note}
          </p>
        )}
      </section>

      <aside className={styles.panel} data-live={live || undefined}>
        <div className={styles.cards} role="group" aria-label={t.frameLabel}>
          {frameIds.map((id) => {
            // the picked frame shows its picked colour, the others their first one
            const shown = id === pick.frame ? colour.id : frames[id].colours[0].id;
            return (
              <button
                key={id}
                type="button"
                className={styles.card}
                aria-pressed={id === pick.frame}
                onClick={() => setPick({ frame: id, colour: frames[id].colours[0].id })}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- small cut-outs, already sized */}
                <img src={`/front/${id}-${shown}.webp`} alt="" width={640} height={221} />
                <span>{frames[id].name}</span>
              </button>
            );
          })}
        </div>
        <p className={styles.info}>
          <strong>{frame.name}</strong> · {frame.shape} · <span className={styles.price}>{site.frames[pick.frame].price}</span>
        </p>
        <div className={styles.row} role="group" aria-label={t.colourLabel}>
          {frame.colours.map((c) => (
            <button
              key={c.id}
              type="button"
              className={styles.dot}
              style={{ "--a": c.swatch, "--b": c.swatch2 ?? c.swatch } as React.CSSProperties}
              aria-pressed={c.id === colour.id}
              aria-label={c.name}
              title={c.name}
              onClick={() => setPick({ frame: pick.frame, colour: c.id })}
            />
          ))}
          <span className={styles.colourName}>{colour.name}</span>
        </div>
        <label className={styles.size}>
          <span>{t.sizeLabel}</span>
          <input
            type="range"
            min={SIZE.min}
            max={SIZE.max}
            step={1}
            value={size}
            onChange={(e) => setSize(Number(e.target.value))}
            aria-valuetext={`${size}%`}
          />
          <output>{size}%</output>
        </label>
      </aside>
    </main>
  );
}
