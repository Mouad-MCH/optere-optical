"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { markIntroDone } from "@/lib/intro";
import { site } from "@/content/site";
import styles from "./loader.module.css";

gsap.registerPlugin(useGSAP);

// Eye-test chart lines, biggest first
const chart = ["E", "F P", "T O Z", "L P E D", "P E C F D"];

/**
 * First-visit loader: an eye chart comes into focus while a counter runs 000 → 100,
 * then a round "iris" opens in the middle and the site appears. 1.5 s in total.
 */
export function Loader() {
  const root = useRef<HTMLDivElement>(null);
  const chartRef = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const ring = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      const html = document.documentElement;
      if (html.dataset.loader === "skip") {
        el.style.display = "none";
        markIntroDone();
        return;
      }

      html.style.overflow = "hidden";
      const n = { v: 0 };
      gsap
        .timeline({
          onComplete() {
            try {
              localStorage.setItem("optere-seen", "1");
            } catch {}
            html.style.overflow = "";
            el.style.display = "none";
          },
        })
        .to(n, {
          v: 100,
          duration: 1,
          ease: "power2.inOut",
          onUpdate() {
            count.current!.textContent = String(Math.round(n.v)).padStart(3, "0");
          },
        })
        .fromTo(chartRef.current, { filter: "blur(12px)", scale: 1.06 }, { filter: "blur(0px)", scale: 1, duration: 1, ease: "power2.out" }, 0)
        .call(markIntroDone, [], 0.95)
        // the iris: a hole that opens from the centre, with a thin ring on its edge
        .set(ring.current, { opacity: 1 }, 1)
        .fromTo(el, { "--r": "0vmax" }, { "--r": "75vmax", duration: 0.5, ease: "power3.in" }, 1);
    },
    { scope: root },
  );

  return (
    <div ref={root} className={`site-loader ${styles.loader}`} role="progressbar" aria-label={site.loader.label}>
      <div ref={chartRef} className={styles.chart} aria-hidden>
        {chart.map((line, i) => (
          <p key={i} className={styles.line} style={{ ["--i" as string]: i }}>
            {line}
          </p>
        ))}
      </div>
      <span className={styles.brand} aria-hidden>
        {site.name}
      </span>
      <span ref={count} className={styles.count} aria-hidden>
        000
      </span>
      <span ref={ring} className={styles.ring} aria-hidden />
    </div>
  );
}
