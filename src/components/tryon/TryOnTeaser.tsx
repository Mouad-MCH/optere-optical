"use client";

import { useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { frames } from "@/components/glasses/frames";
import { Photo } from "@/components/photo/Photo";
import { Heading } from "@/components/section/Heading";
import section from "@/components/section/section.module.css";
import { site } from "@/content/site";
import { reveal } from "@/lib/reveal";
import { useSelection } from "@/lib/selection";
import styles from "./tryon.module.css";

/**
 * Try-on teaser: a face in a phone, a quick "scan", then the frame picked in the hero drops onto it.
 * The real camera try-on is /try-on (step 8); until then the button says "Coming soon".
 */
export function TryOnTeaser() {
  const root = useRef<HTMLElement>(null);
  const { frame, colour } = useSelection();
  const t = site.tryon;
  const f = t.face;
  const colourName = frames[frame].colours.find((c) => c.id === colour)?.name ?? "";

  // face points for the "scan", placed around the glasses' spot so they follow the photo's numbers
  const u = f.width / 2.4; // about the distance between the pupils
  const points = [
    [-u / 2, 0], [u / 2, 0], // pupils
    [0, u * 0.55], [-u * 0.3, u * 0.95], [u * 0.3, u * 0.95], [0, u * 1.5], // nose, mouth, chin
    ...Array.from({ length: 10 }, (_, k) => {
      const a = Math.PI * (0.05 + (0.9 * k) / 9);
      return [Math.cos(a) * u * 1.25, u * 0.35 + Math.sin(a) * u * 1.25] as const;
    }),
  ].map(([dx, dy]) => [f.x + dx, f.y + dy * 0.75]); // in % of the photo; it is 3:4, so the same length is fewer % down than across

  useGSAP(
    () => {
      reveal(root.current!);
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({ scrollTrigger: { trigger: q("[data-phone]")[0], start: "top 70%", once: true } });
        tl.from(q("[data-phone]"), { y: 80, rotate: 3, autoAlpha: 0, duration: 1, ease: "power3.out" })
          .fromTo(q("[data-scan]"), { yPercent: -100, autoAlpha: 1 }, { yPercent: 100, duration: 1.1, ease: "power1.inOut" }, 0.5)
          .set(q("[data-scan]"), { autoAlpha: 0 })
          .from(q("[data-point]"), { scale: 0, autoAlpha: 0, duration: 0.3, stagger: 0.03, ease: "back.out(3)" }, 0.8)
          .to(q("[data-point]"), { autoAlpha: 0, duration: 0.4, stagger: 0.01 }, ">0.25")
          .from(q("[data-glasses]"), { yPercent: -260, rotate: -14, autoAlpha: 0, duration: 0.9, ease: "bounce.out" }, "<")
          .from(q("[data-chip]"), { y: 12, autoAlpha: 0, duration: 0.5, ease: "power3.out" }, ">-0.2");
      });
      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(q("[data-point], [data-scan]"), { autoAlpha: 0 });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} className={`${section.section} ${section.dark} ${styles.tryon}`} aria-labelledby="tryon-title">
      <div className={styles.text}>
        <Heading id="tryon-title" kicker={t.kicker} title={t.title} intro={t.text} />
        <div className={styles.actions} data-reveal="up">
          <button type="button" className={styles.cta} disabled>
            {t.cta}
          </button>
          <p className={styles.privacy}>
            <Lock />
            {t.privacy}
          </p>
        </div>
      </div>

      <div className={styles.phone} data-phone>
        <div className={styles.screen}>
          <Photo pic={f.photo} alt={f.alt} width={720} height={960} sizes="(max-width: 720px) 80vw, 22rem" />
          <span className={styles.scan} data-scan aria-hidden />
          <svg className={styles.points} viewBox="0 0 75 100" aria-hidden>
            {points.map(([x, y], k) => (
              <circle key={k} cx={x * 0.75} cy={y} r="0.8" data-point />
            ))}
          </svg>
          <Image
            className={styles.glasses}
            data-glasses
            src={`/front/${frame}-${colour}.webp`}
            alt={`${frames[frame].name} glasses, ${colourName}`}
            width={640}
            height={260}
            unoptimized
            style={{ left: `${f.x}%`, top: `${f.y}%`, width: `${f.width}%`, rotate: `${f.tilt}deg` }}
          />
          <span className={styles.chip} data-chip>
            {frames[frame].name} · {colourName}
          </span>
        </div>
      </div>
    </section>
  );
}

function Lock() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden>
      <rect x="5" y="11" width="14" height="9" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}
