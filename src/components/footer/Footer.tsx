"use client";

import { useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";
import { site } from "@/content/site";
import { reveal } from "@/lib/reveal";
import styles from "./footer.module.css";

gsap.registerPlugin(SplitText);

// the 3 frames on the stand, left / middle (top step) / right
const stand = [
  { src: "/front/atlas-gold.webp", alt: "Atlas glasses in gold" },
  { src: "/front/agdal-tortoise.webp", alt: "Agdal glasses in tortoise" },
  { src: "/front/midnight-steel.webp", alt: "Midnight sunglasses in steel" },
];

/** Footer: the 3 frames rise on a stepped stand, then a huge OPTÈRE whose letters rise in. */
export function Footer() {
  const root = useRef<HTMLElement>(null);
  const ft = site.footer;

  useGSAP(
    () => {
      reveal(root.current!);
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // the steps grow up from the floor
        gsap.from(q("[data-step]"), {
          clipPath: "inset(100% 0% 0% 0%)",
          duration: 1.1,
          stagger: 0.12,
          ease: "power3.out",
          scrollTrigger: { trigger: q("[data-stand]")[0], start: "top 85%", once: true },
        });
        gsap.from(q("[data-on-stand]"), {
          y: 60,
          autoAlpha: 0,
          duration: 1,
          stagger: 0.12,
          ease: "power3.out",
          delay: 0.35,
          scrollTrigger: { trigger: q("[data-stand]")[0], start: "top 85%", once: true },
        });
        SplitText.create(q("[data-logo]")[0], {
          type: "chars",
          mask: "chars",
          onSplit: (self) =>
            gsap.from(self.chars, {
              yPercent: 105,
              duration: 1.2,
              stagger: 0.06,
              ease: "power4.out",
              scrollTrigger: { trigger: self.chars[0].parentElement, start: "top 95%", once: true },
              // the masks clip the accent on the È, so put the plain text back once the letters are up
              onComplete: () => self.revert(),
            }),
        });
      });
    },
    { scope: root },
  );

  return (
    <footer ref={root} className={styles.footer}>
      <div className={styles.cols}>
        <div data-reveal="up">
          <h2 className={styles.label}>{ft.visit}</h2>
          <p>{site.shop.address}</p>
          <p>{site.shop.hours}</p>
        </div>
        <div data-reveal="up">
          <h2 className={styles.label}>{ft.contact}</h2>
          <p>
            <a href={site.shop.whatsappLink} target="_blank" rel="noopener noreferrer">
              WhatsApp {site.shop.whatsapp}
            </a>
          </p>
          <p>Instagram {ft.instagram}</p>
        </div>
        <nav data-reveal="up" aria-label={ft.menu}>
          <h2 className={styles.label}>{ft.menu}</h2>
          <ul>
            {site.nav.map((n) => (
              <li key={n.href}>
                <a href={n.href}>{n.label}</a>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className={styles.stand} data-stand aria-hidden>
        {stand.map((g, k) => (
          <div key={g.src} className={styles.step} data-pos={k}>
            <Image className={styles.glasses} data-on-stand src={g.src} alt="" width={640} height={260} unoptimized sizes="20vw" />
            <span className={styles.block} data-step />
          </div>
        ))}
      </div>

      <p className={styles.logo} data-logo aria-label={site.name}>
        {site.name}
      </p>

      <div className={styles.bottom}>
        <span>{ft.rights}</span>
        <span>{ft.concept}</span>
      </div>
    </footer>
  );
}
