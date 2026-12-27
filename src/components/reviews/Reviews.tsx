"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Photo } from "@/components/photo/Photo";
import { Heading } from "@/components/section/Heading";
import section from "@/components/section/section.module.css";
import { site } from "@/content/site";
import { reveal } from "@/lib/reveal";
import styles from "./reviews.module.css";

const rv = site.reviews;

/**
 * Reviews: cards sliding slowly in a loop (paused on hover), with stars that fill in
 * the first time the section comes into view.
 */
export function Reviews() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      reveal(root.current!);
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const stars = q("[data-stars]") as HTMLElement[];
        const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top 70%", once: true } });
        stars.forEach((el, k) => {
          const to = Number(el.dataset.stars);
          const p = { v: 0 };
          const set = () => el.style.setProperty("--fill", `${p.v}%`);
          set();
          tl.to(p, { v: to, duration: 1.2, ease: "power2.out", onUpdate: set }, Math.min(k, 8) * 0.08);
        });
      });
    },
    { scope: root },
  );

  // the list twice, so the loop has no gap; the copy is hidden from screen readers
  const cards = [...rv.list.map((r) => ({ ...r, copy: false })), ...rv.list.map((r) => ({ ...r, copy: true }))];

  return (
    <section ref={root} className={`${section.section} ${styles.reviews}`} aria-labelledby="reviews-title">
      <div className={styles.top}>
        <Heading id="reviews-title" kicker={rv.kicker} title={rv.title} />
        <p className={styles.rating} data-reveal="up">
          <Stars value={4.9} big />
          <b>{rv.rating}</b> {rv.ratingNote}
        </p>
      </div>

      <div className={styles.viewport}>
        <ul className={styles.track}>
          {cards.map((r, k) => (
            <li key={k} className={styles.card} aria-hidden={r.copy || undefined}>
              <Stars value={r.stars} />
              <blockquote className={styles.quote}>“{r.text}”</blockquote>
              <div className={styles.who}>
                <Photo pic={r.photo} alt="" width={240} height={240} sizes="2.6rem" />
                <span>
                  <b>{r.name}</b>
                  <small>{r.what}</small>
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Stars({ value, big = false }: { value: number; big?: boolean }) {
  const pct = (value / 5) * 100;
  return (
    <span
      className={`${styles.stars} ${big ? styles.big : ""}`}
      role="img"
      aria-label={`${value} out of 5 stars`}
      data-stars={pct}
      style={{ ["--fill" as string]: `${pct}%` }}
    >
      {/* grey stars underneath, filled stars on top clipped to --fill */}
      <span>★★★★★</span>
      <span className={styles.on}>★★★★★</span>
    </span>
  );
}
