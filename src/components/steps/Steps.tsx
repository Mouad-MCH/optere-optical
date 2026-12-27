"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Photo } from "@/components/photo/Photo";
import { Heading } from "@/components/section/Heading";
import section from "@/components/section/section.module.css";
import { site } from "@/content/site";
import { reveal } from "@/lib/reveal";
import styles from "./steps.module.css";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * 4 steps: a line draws itself as you scroll (across on wide screens, down on phones),
 * and each step comes in when the line reaches it.
 */
export function Steps() {
  const root = useRef<HTMLElement>(null);
  const s = site.steps;

  useGSAP(
    () => {
      reveal(root.current!);
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();
      mm.add(
        { wide: "(min-width: 721px) and (prefers-reduced-motion: no-preference)", narrow: "(max-width: 720px) and (prefers-reduced-motion: no-preference)" },
        (ctx) => {
          const { wide } = ctx.conditions as { wide: boolean };
          const items = q("[data-step]");
          const tl = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: { trigger: q("[data-steps]")[0], start: wide ? "top 75%" : "top 70%", end: wide ? "bottom 60%" : "bottom 55%", scrub: 0.6 },
          });
          tl.fromTo(q("[data-fill]"), wide ? { scaleX: 0 } : { scaleY: 0 }, wide ? { scaleX: 1, duration: 1 } : { scaleY: 1, duration: 1 }, 0);
          items.forEach((el, k) => {
            // each step appears just before the line reaches its circle
            const at = Math.max(0, k / (items.length - 1) - 0.08);
            tl.fromTo(el, { autoAlpha: 0.15, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.12, ease: "power2.out" }, at);
            tl.fromTo(el.querySelector("[data-ring]"), { scale: 0.7 }, { scale: 1, duration: 0.12, ease: "back.out(2)" }, at);
          });
        },
      );
    },
    { scope: root },
  );

  return (
    <section ref={root} className={`${section.section} ${styles.steps}`} aria-labelledby="steps-title">
      <Heading id="steps-title" kicker={s.kicker} title={s.title} />
      <div className={styles.wrap} data-steps>
        <span className={styles.track} aria-hidden>
          <span className={styles.fill} data-fill />
        </span>
        <ol className={styles.list}>
          {s.list.map((step, k) => (
            <li key={step.title} className={styles.step} data-step>
              <span className={styles.ring} data-ring>
                <Photo pic={step.photo} alt={step.alt} width={640} height={640} sizes="(max-width: 720px) 6rem, 12rem" />
              </span>
              <span className={styles.num}>{pad(k + 1)}</span>
              <h3 className={styles.title}>{step.title}</h3>
              <p className={styles.text}>{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
