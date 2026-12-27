"use client";

import { useRef } from "react";
import Image from "next/image";
import { useGSAP } from "@gsap/react";
import { frames, type FrameId } from "@/components/glasses/frames";
import { Photo } from "@/components/photo/Photo";
import { Heading } from "@/components/section/Heading";
import section from "@/components/section/section.module.css";
import { site } from "@/content/site";
import type { Pic } from "@/lib/media";
import { reveal } from "@/lib/reveal";
import { setSelection, useSelection } from "@/lib/selection";
import styles from "./frames.module.css";

const is3d = (id: string): id is FrameId => id in frames;

type Dot = { name: string; swatch: string; swatch2?: string };
/** a card in site.grid; the 3D frames take their price and colours from frames.ts instead */
type Card = { id: string; name: string; shape: string; photo: Pic; alt: string; price?: string; colours?: readonly Dot[] };

/** Picks a frame for the hero (and The Lab) and goes back up to it. */
function showAbove(frame: FrameId, colour: string) {
  setSelection({ frame, colour });
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
}

/**
 * Frames grid: 6 cards. Atlas, Midnight and Agdal (the 3D ones) switch the hero when clicked;
 * the other 3 are only in the shop, so they lead to the booking form.
 */
export function FramesGrid() {
  const root = useRef<HTMLElement>(null);
  const picked = useSelection();
  const g = site.grid;

  useGSAP(() => void reveal(root.current!), { scope: root });

  return (
    <section ref={root} id="frames" className={`${section.section} ${styles.frames}`} aria-labelledby="frames-title">
      <Heading id="frames-title" kicker={g.kicker} title={g.title} intro={g.intro} />

      <ul className={styles.grid}>
        {(g.cards as readonly Card[]).map((card) => {
          const id = card.id;
          const info = is3d(id) ? frames[id] : null;
          const live = !!info;
          const colours: readonly Dot[] = info ? info.colours : (card.colours ?? []);
          const price = info ? site.frames[info.id].price : card.price;
          // the colour shown on the small cut-out: the one picked in the hero, if it's this frame
          const colour = info ? (picked.frame === info.id ? picked.colour : info.colours[0].id) : "";

          const body = (
            <>
              <span className={styles.photo}>
                <Photo pic={card.photo} alt={card.alt} width={800} height={1000} sizes="(max-width: 720px) 50vw, 33vw" />
                {!live && <span className={styles.badge}>{g.inStore}</span>}
                {info && (
                  <span className={styles.cutout}>
                    <Image src={`/front/${info.id}-${colour}.webp`} alt="" width={640} height={260} unoptimized />
                  </span>
                )}
              </span>
              <span className={styles.meta}>
                <span className={styles.name}>{card.name}</span>
                <span className={styles.price}>{price}</span>
              </span>
              <span className={styles.sub}>
                <span>{card.shape}</span>
                <span className={styles.dots} aria-label={colours.map((c) => c.name).join(", ")}>
                  {colours.map((c) => (
                    <i
                      key={c.name}
                      title={c.name}
                      style={{ background: c.swatch2 ? `linear-gradient(135deg, ${c.swatch} 50%, ${c.swatch2} 50%)` : c.swatch }}
                    />
                  ))}
                </span>
              </span>
              <span className={styles.action}>
                {live ? g.show : g.tryInStore}
                <Arrow up={live} />
              </span>
            </>
          );

          return (
            <li key={card.id} data-reveal="up">
              {info ? (
                <button type="button" className={styles.card} onClick={() => showAbove(info.id, colour)}>
                  {body}
                </button>
              ) : (
                <a href="#book" className={styles.card}>
                  {body}
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Arrow({ up }: { up: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden style={up ? { rotate: "-90deg" } : undefined}>
      <path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
