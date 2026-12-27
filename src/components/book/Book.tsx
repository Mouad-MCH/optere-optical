"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import { useGSAP } from "@gsap/react";
import { Heading } from "@/components/section/Heading";
import section from "@/components/section/section.module.css";
import { site } from "@/content/site";
import { reveal } from "@/lib/reveal";
import { AgdalMap } from "./AgdalMap";
import styles from "./book.module.css";

const b = site.book;
const f = b.form;
const { from, to, closedDay } = site.shop.open;

/** every half hour from opening to the last slot before closing, e.g. 10:00 … 19:30 */
const times = Array.from({ length: (to - from) * 2 }, (_, k) => {
  const m = from * 60 + k * 30;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
});

/**
 * Book / visit: the group photo, the booking form next to WhatsApp, then the address,
 * hours and a map. Sending the form for real comes in step 7; for now it hands the
 * details over to WhatsApp.
 */
export function Book() {
  const root = useRef<HTMLElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);

  useGSAP(() => void reveal(root.current!), { scope: root });

  // no past days (set after load, so the server and the browser agree on the markup)
  useEffect(() => {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    dateRef.current!.min = d.toISOString().slice(0, 10);
  }, []);

  const checkDay = (input: HTMLInputElement) => {
    const day = input.valueAsDate?.getUTCDay();
    input.setCustomValidity(day === closedDay ? f.closedSunday : "");
  };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const text = `Hello OPTÈRE, I'd like to book: ${data.get("what")} on ${data.get("date")} at ${data.get("time")}. ${data.get("name")}, ${data.get("phone")}`;
    setMessage(text);
  };

  return (
    <section ref={root} id="book" className={`${section.section} ${styles.book}`} aria-labelledby="book-title">
      <Heading id="book-title" kicker={b.kicker} title={b.title} intro={b.intro} />

      <div className={styles.photo} data-reveal="clip">
        <Image src={b.photo} alt={b.photoAlt} width={1600} height={800} unoptimized sizes="100vw" />
      </div>

      <div className={styles.grid}>
        <form className={styles.form} onSubmit={submit} data-reveal="up">
          <label className={styles.field}>
            <span>{f.name}</span>
            <input name="name" autoComplete="name" required />
          </label>
          <label className={styles.field}>
            <span>{f.phone}</span>
            <input name="phone" type="tel" autoComplete="tel" placeholder={f.phoneHint} pattern="[+0-9 ]{9,}" required />
          </label>

          <fieldset className={styles.what}>
            <legend>{f.what}</legend>
            {f.whatOptions.map((o, k) => (
              <label key={o}>
                <input type="radio" name="what" value={o} defaultChecked={k === 0} />
                <span>{o}</span>
              </label>
            ))}
          </fieldset>

          <div className={styles.row}>
            <label className={styles.field}>
              <span>{f.date}</span>
              <input ref={dateRef} name="date" type="date" required onChange={(e) => checkDay(e.currentTarget)} />
            </label>
            <label className={styles.field}>
              <span>{f.time}</span>
              <select name="time" required defaultValue="">
                <option value="" disabled>
                  --:--
                </option>
                {times.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
          </div>

          <button type="submit" className={styles.submit}>
            {f.submit}
          </button>

          {message && (
            <p className={styles.note} role="status">
              {f.notYet}{" "}
              <a href={`${site.shop.whatsappLink}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">
                {f.sendOnWhatsapp} →
              </a>
            </p>
          )}
        </form>

        <aside className={styles.side}>
          <div className={styles.chat} data-reveal="up">
            <h3>{b.whatsapp.title}</h3>
            <p>{b.whatsapp.text}</p>
            <a className={styles.wa} href={site.shop.whatsappLink} target="_blank" rel="noopener noreferrer">
              <WhatsApp />
              {b.whatsapp.cta}
            </a>
            <small>{site.shop.whatsapp}</small>
          </div>

          <div id="visit" className={styles.visit} data-reveal="up">
            <h3>{b.visit.title}</h3>
            <p>{site.shop.address}</p>
            <p>
              {b.visit.hoursLabel} {site.shop.hours}
            </p>
            <div className={styles.media}>
              <Image src={b.visit.photo} alt={b.visit.photoAlt} width={1000} height={750} unoptimized sizes="(max-width: 820px) 50vw, 20vw" />
              <AgdalMap label={b.visit.mapAlt} />
            </div>
            <a className={styles.mapLink} href={site.shop.mapsLink} target="_blank" rel="noopener noreferrer">
              {b.visit.mapLink} ↗
            </a>
          </div>
        </aside>
      </div>
    </section>
  );
}

function WhatsApp() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
      <path
        fill="currentColor"
        d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.4.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"
      />
    </svg>
  );
}
