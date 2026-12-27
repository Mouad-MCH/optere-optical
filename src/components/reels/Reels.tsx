"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { useGSAP } from "@gsap/react";
import { frames } from "@/components/glasses/frames";
import { reelPoster } from "@/lib/media";
import { Heading } from "@/components/section/Heading";
import section from "@/components/section/section.module.css";
import { site } from "@/content/site";
import { reveal } from "@/lib/reveal";
import { setSelection } from "@/lib/selection";
import styles from "./reels.module.css";

const r = site.reels;

/** Reduced motion or Save-Data: posters only, nothing plays. */
function stillOnly() {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  return matchMedia("(prefers-reduced-motion: reduce)").matches || !!nav.connection?.saveData;
}

/**
 * Video reels: 5 vertical clips in a scroll-snap carousel. Only the centred clip plays,
 * and only while the section is on screen; the others show their poster.
 */
export function Reels() {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLUListElement>(null);
  const videos = useRef<(HTMLVideoElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const [onScreen, setOnScreen] = useState(false);

  useGSAP(() => void reveal(root.current!), { scope: root });

  // which clip is nearest the middle of the track
  const measure = useCallback(() => {
    const t = track.current;
    if (!t) return;
    const mid = t.scrollLeft + t.clientWidth / 2;
    let best = 0;
    let dist = Infinity;
    [...t.children].forEach((li, k) => {
      const el = li as HTMLElement;
      const d = Math.abs(el.offsetLeft + el.offsetWidth / 2 - mid);
      if (d < dist) [dist, best] = [d, k];
    });
    setActive(best);
  }, []);

  useEffect(() => {
    const t = track.current!;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure);
    };
    // start on the middle clip, so there are clips on both sides
    const mid = t.children[Math.floor(r.list.length / 2)] as HTMLElement;
    t.scrollLeft = mid.offsetLeft + mid.offsetWidth / 2 - t.clientWidth / 2;
    raf = requestAnimationFrame(measure);
    t.addEventListener("scroll", onScroll, { passive: true });
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { threshold: 0.35 });
    io.observe(root.current!);
    return () => {
      t.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [measure]);

  // play the centred clip, pause (and rewind) the rest
  useEffect(() => {
    const still = stillOnly();
    videos.current.forEach((v, k) => {
      if (!v) return;
      if (k === active && onScreen && !still) {
        v.play().catch(() => {});
      } else {
        v.pause();
        if (k !== active) v.currentTime = 0;
      }
    });
  }, [active, onScreen]);

  const go = (k: number) => {
    const t = track.current!;
    const li = t.children[Math.max(0, Math.min(r.list.length - 1, k))] as HTMLElement;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    t.scrollTo({ left: li.offsetLeft + li.offsetWidth / 2 - t.clientWidth / 2, behavior: still ? "auto" : "smooth" });
  };

  // drag with a mouse (touch already swipes natively)
  const drag = useRef({ on: false, x: 0, left: 0, moved: false });
  const down = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    drag.current = { on: true, x: e.clientX, left: track.current!.scrollLeft, moved: false };
    track.current!.dataset.dragging = "true";
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d.on) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 4) d.moved = true;
    track.current!.scrollLeft = d.left - dx;
  };
  const up = () => {
    if (!drag.current.on) return;
    drag.current.on = false;
    delete track.current!.dataset.dragging; // snap takes over again and settles on a clip
  };

  const pick = (frame: (typeof r.list)[number]["frame"], colour: string) => {
    if (drag.current.moved) return;
    setSelection({ frame, colour });
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
  };

  return (
    <section ref={root} className={`${section.section} ${section.dark} ${styles.reels}`} aria-labelledby="reels-title">
      <div className={styles.top}>
        <Heading id="reels-title" kicker={r.kicker} title={r.title} />
        <div className={styles.arrows} data-reveal="up">
          <button type="button" onClick={() => go(active - 1)} disabled={active === 0} aria-label={r.prev}>
            <Arrow flip />
          </button>
          <button type="button" onClick={() => go(active + 1)} disabled={active === r.list.length - 1} aria-label={r.next}>
            <Arrow />
          </button>
        </div>
      </div>

      <ul
        ref={track}
        className={styles.track}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerLeave={up}
        onClickCapture={(e) => drag.current.moved && e.preventDefault()}
      >
        {r.list.map((clip, k) => {
          const info = frames[clip.frame];
          const colourName = info.colours.find((c) => c.id === clip.colour)?.name ?? "";
          return (
            <li key={clip.id} className={styles.clip} data-active={k === active} data-reveal="up">
              <div className={styles.frame} onClick={() => k !== active && go(k)}>
                <video
                  ref={(v) => void (videos.current[k] = v)}
                  muted
                  loop
                  playsInline
                  preload="none"
                  poster={reelPoster(clip.id)}
                  aria-label={clip.alt}
                  disablePictureInPicture
                >
                  <source src={`/media/reels/${clip.id}.webm`} type='video/webm; codecs="av01.0.05M.08"' />
                  <source src={`/media/reels/${clip.id}.mp4`} type="video/mp4" />
                </video>
              </div>
              <button type="button" className={styles.tag} onClick={() => pick(clip.frame, clip.colour)}>
                {r.wearing} <b>{info.name}</b> · {colourName}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Arrow({ flip = false }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden style={flip ? { transform: "scaleX(-1)" } : undefined}>
      <path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
