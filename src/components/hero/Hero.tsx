"use client";

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";
import { frameIds, frames } from "@/components/glasses/frames";
import { site } from "@/content/site";
import { onIntroDone } from "@/lib/intro";
import { setSelection, useSelection, type Selection } from "@/lib/selection";
import styles from "./hero.module.css";

gsap.registerPlugin(useGSAP, SplitText);

const src = (f: string, c: string) => `/hero/${f}-${c}.webp`;

/**
 * Home hero: one frame in the centre (a still image of the 3D model, no WebGL here),
 * its name huge and blurred behind it, arrows to change frame, dots to change colour.
 */
export function Hero() {
  const root = useRef<HTMLElement>(null);
  const bigRef = useRef<HTMLParagraphElement>(null);
  const imgWrap = useRef<HTMLDivElement>(null);
  const [fi, setFi] = useState(0);
  const [ci, setCi] = useState(0);
  const dir = useRef(0); // -1 / 1 while changing frame, 0 for a colour change
  const busy = useRef(false);

  const frame = frames[frameIds[fi]];
  const colour = frame.colours[ci];

  // Entrance, once the loader opens (or straight away on later visits)
  useGSAP(
    () => {
      const html = document.documentElement;
      const mm = gsap.matchMedia();
      mm.add(
        { motion: "(prefers-reduced-motion: no-preference)", still: "(prefers-reduced-motion: reduce)" },
        (ctx) => {
          const { motion } = ctx.conditions as { motion: boolean };
          const q = gsap.utils.selector(root);
          const split = motion ? SplitText.create(bigRef.current, { type: "chars" }) : null;
          gsap.set(q("[data-in]"), { autoAlpha: 0 });
          if (split) gsap.set(split.chars, { autoAlpha: 0, yPercent: 40, filter: "blur(24px)" });
          delete html.dataset.intro;

          const play = () => {
            const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
            if (!motion) {
              tl.to([...q("[data-in]")], { autoAlpha: 1, duration: 0.4 });
              return;
            }
            tl.to(split!.chars, { autoAlpha: 1, yPercent: 0, filter: "blur(0px)", duration: 1.1, stagger: 0.05 })
              .fromTo(q("[data-in='glasses']"), { autoAlpha: 0, y: 60, rotate: -4 }, { autoAlpha: 1, y: 0, rotate: 0, duration: 1.2 }, 0.15)
              .fromTo(q("[data-in='bar']"), { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.8 }, 0.45)
              .fromTo(q("[data-in='side']"), { autoAlpha: 0, x: -16 }, { autoAlpha: 1, x: 0, duration: 0.6, stagger: 0.06 }, 0.5)
              .fromTo(q("[data-in='top']"), { autoAlpha: 0, y: -12 }, { autoAlpha: 1, y: 0, duration: 0.6 }, 0.3)
              .to(q("[data-in='arrows']"), { autoAlpha: 1, duration: 0.6 }, 0.7)
              // after the entrance the name keeps its soft blur
              .add(() => split!.revert(), ">");
          };
          return onIntroDone(play);
        },
      );
    },
    { scope: root },
  );

  // Load the other 8 images when the browser is idle, so switching is instant
  useEffect(() => {
    const load = () => {
      for (const f of frameIds) for (const c of frames[f].colours) new window.Image().src = src(f, c.id);
    };
    const idle = typeof requestIdleCallback === "function";
    const id = idle ? requestIdleCallback(load, { timeout: 3000 }) : setTimeout(load, 1500);
    return () => (idle ? cancelIdleCallback(id as number) : clearTimeout(id));
  }, []);

  // After a change: bring the new frame in
  useLayoutEffect(() => {
    const d = dir.current;
    if (!busy.current) return;
    const img = imgWrap.current!.querySelector("img")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    img.decode().catch(() => {}).finally(() => {
      const tl = gsap.timeline({ onComplete: () => void (busy.current = false) });
      if (d && !still) {
        tl.fromTo(imgWrap.current, { x: d * 140, rotate: d * 6, autoAlpha: 0 }, { x: 0, rotate: 0, autoAlpha: 1, duration: 0.7, ease: "power3.out" })
          .fromTo(bigRef.current, { autoAlpha: 0, x: d * 60 }, { autoAlpha: 1, x: 0, duration: 0.6, ease: "power2.out" }, 0.05);
      } else {
        tl.fromTo(imgWrap.current, { autoAlpha: 0, scale: still ? 1 : 0.97 }, { autoAlpha: 1, scale: 1, duration: 0.35, ease: "power2.out" });
        if (d) tl.fromTo(bigRef.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 }, 0);
      }
    });
  }, [fi, ci]);

  // click handler: send the current frame out, then swap (the effect above brings the new one in)
  const change = (nextFi: number, nextCi: number, d: number) => {
    if (busy.current || (nextFi === fi && nextCi === ci)) return;
    busy.current = true;
    dir.current = d;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tl = gsap.timeline({
      onComplete: () => {
        setFi(nextFi);
        setCi(nextCi);
        // The Lab further down shows the same frame and colour
        const f = frameIds[nextFi];
        setSelection({ frame: f, colour: frames[f].colours[nextCi].id });
      },
    });
    if (d && !still) {
      tl.to(imgWrap.current, { x: -d * 140, rotate: -d * 6, autoAlpha: 0, duration: 0.35, ease: "power2.in" })
        .to(bigRef.current, { autoAlpha: 0, x: -d * 60, duration: 0.3, ease: "power2.in" }, 0);
    } else {
      tl.to(imgWrap.current, { autoAlpha: 0, scale: still ? 1 : 0.97, duration: 0.18, ease: "power2.in" });
      if (d) tl.to(bigRef.current, { autoAlpha: 0, duration: 0.18 }, 0);
    }
  };

  const step = (d: number) => change((fi + d + frameIds.length) % frameIds.length, 0, d);

  // A frame picked further down the page (a card in the frames grid) shows up here too
  const picked = useSelection();
  const follow = useEffectEvent((s: Selection) => {
    const nf = frameIds.indexOf(s.frame);
    const nc = Math.max(0, frames[s.frame].colours.findIndex((c) => c.id === s.colour));
    if (nf !== fi || nc !== ci) change(nf, nc, nf === fi ? 0 : nf > fi ? 1 : -1);
  });
  useEffect(() => follow(picked), [picked]);

  return (
    <section ref={root} className={styles.hero} aria-labelledby="hero-title" onKeyDown={(e) => {
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    }}>
      <header className={styles.top} data-in="top">
        <a href="#" className={styles.logo}>{site.name}</a>
        <a href="#book" className={styles.topLink}>{site.hero.bookEyeTest}</a>
      </header>

      <h1 id="hero-title" className="sr-only">
        {site.name}, {site.tagline}. {site.hero.title}.
      </h1>

      <nav className={styles.side} aria-label="Sections">
        <ul>
          {site.nav.map((n) => (
            <li key={n.href} data-in="side">
              <a href={n.href}>{n.label}</a>
            </li>
          ))}
        </ul>
      </nav>

      <div className={styles.stage}>
        <p ref={bigRef} className={styles.big} style={{ ["--len" as string]: frame.name.length }} aria-hidden>
          {frame.name.toUpperCase()}
        </p>
        <div ref={imgWrap} className={styles.glasses} data-in="glasses">
          <Image
            src={src(frame.id, colour.id)}
            alt={`${frame.name} glasses in ${colour.name}`}
            width={1600}
            height={1000}
            unoptimized
            preload={fi === 0 && ci === 0}
            loading="eager"
            fetchPriority="high"
            sizes="(max-width: 720px) 100vw, 64rem"
          />
        </div>
      </div>

      <div className={styles.arrows} data-in="arrows">
        <button type="button" onClick={() => step(-1)} aria-label={site.hero.prev}>
          <Arrow flip />
        </button>
        <button type="button" onClick={() => step(1)} aria-label={site.hero.next}>
          <Arrow />
        </button>
      </div>

      <div className={styles.bar} data-in="bar">
        <p className={styles.name}>
          <span>{frame.name}</span>
          <span className={styles.price}>{site.frames[frame.id].price}</span>
        </p>
        <div className={styles.dots} role="group" aria-label="Colour">
          {frame.colours.map((c, k) => (
            <button
              key={c.id}
              type="button"
              className={styles.dot}
              style={{ background: c.swatch2 ? `linear-gradient(135deg, ${c.swatch} 50%, ${c.swatch2} 50%)` : c.swatch }}
              aria-pressed={k === ci}
              aria-label={c.name}
              title={c.name}
              onClick={() => change(fi, k, 0)}
            />
          ))}
        </div>
        <a href="#book" className={styles.cta}>
          {site.hero.cta}
        </a>
      </div>

      <p className="sr-only" aria-live="polite">
        {frame.name}, {colour.name}
      </p>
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
