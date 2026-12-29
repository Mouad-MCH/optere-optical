"use client";

import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent, type Ref } from "react";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { bookVisit } from "@/app/actions/book";
import { Photo } from "@/components/photo/Photo";
import { Heading } from "@/components/section/Heading";
import section from "@/components/section/section.module.css";
import { site } from "@/content/site";
import {
  addDays,
  allSlots,
  DAYS_AHEAD,
  firstOpenDay,
  isClosed,
  phoneOk,
  shopNow,
  slotsFor,
  toIcs,
  validate,
  whatsappHref,
  type Booking,
  type BookingError,
  type BookState,
} from "@/lib/booking";
import { reveal } from "@/lib/reveal";
import { AgdalMap } from "./AgdalMap";
import styles from "./book.module.css";

const b = site.book;
const f = b.form;
const idle: BookState = { status: "idle" };

/**
 * The server action, plus what happens when the server can't be reached at all (phone offline,
 * or a tab left open across a new deploy): the visitor keeps the WhatsApp way instead of an error page.
 */
async function send(prev: BookState, data: FormData): Promise<BookState> {
  try {
    return await bookVisit(prev, data);
  } catch {
    const field = (k: string) => data.get(k);
    const { values } = validate({ name: field("name"), phone: field("phone"), what: field("what"), date: field("date"), time: field("time") }, new Date());
    return { status: "failed", values };
  }
}

/** "Monday 28 December" */
const longDate = (date: string) =>
  new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));

/**
 * Book / visit: the group photo, the booking form next to WhatsApp, then the address,
 * hours and a map. The form is checked here, then again by the server action, which saves
 * it to the Google Sheet; if that can't happen, the same details go to WhatsApp.
 */
export function Book() {
  const root = useRef<HTMLElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);
  const [state, formAction, pending] = useActionState(send, idle);
  const [time, setTime] = useState("");
  const [open, setOpen] = useState(allSlots);
  /** the result whose "booked" panel was closed with "Book another visit" (the same details
   *  booked again give the same ref, so the result itself is compared, not the ref) */
  const [closed, setClosed] = useState<BookState | null>(null);
  const firstRun = useRef(true);

  useGSAP(() => void reveal(root.current!), { scope: root });

  // first and last day you can pick, in the shop's time (set after load, so the server and the
  // browser agree on the markup)
  // (runs after every render: the form comes back after "Book another visit", and is gone while
  // the "booked" panel shows)
  useEffect(() => {
    const input = dateRef.current;
    if (!input) return;
    const now = new Date();
    input.min = firstOpenDay(now);
    input.max = addDays(shopNow(now).date, DAYS_AHEAD);
  });

  // a link like /?what=fitting#book (from /try-on) opens the form with that choice picked
  useEffect(() => {
    const want = new URLSearchParams(window.location.search).get("what")?.toLowerCase();
    const option = f.whatOptions.find((o) => o.toLowerCase().replace(/\s+/g, "-") === want);
    const radio = option && dateRef.current?.form?.querySelector<HTMLInputElement>(`input[name="what"][value="${option}"]`);
    if (radio) radio.checked = true;
  }, []);

  const done = state.status === "done" && state !== closed ? state.booking : null;

  // the panel swap changes the page height: re-measure the scroll triggers (before scrolling, so the
  // refresh can't stop the scroll), then bring the result into view
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    ScrollTrigger.refresh();
    if (!done) return;
    doneRef.current?.focus({ preventScroll: true });
    doneRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [done]);

  const pickDay = (input: HTMLInputElement) => {
    input.setCustomValidity(isClosed(input.value) ? f.errors.closed : "");
    const slots = input.value ? slotsFor(input.value, new Date()) : allSlots;
    setOpen(slots);
    if (!slots.includes(time)) setTime("");
  };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => formAction(data));
  };

  const again = () => {
    setClosed(state);
    setTime("");
    setOpen(allSlots);
  };

  const errors: BookingError[] = state.status === "invalid" ? state.errors : [];
  const error = (...keys: BookingError[]) => {
    const k = keys.find((x) => errors.includes(x));
    return k ? (
      <small className={styles.error} id={`book-${k}-error`}>
        {f.errors[k]}
      </small>
    ) : null;
  };
  const invalid = (...keys: BookingError[]) => keys.some((k) => errors.includes(k)) || undefined;
  const problem = state.status === "unavailable" || state.status === "failed" || state.status === "limited" ? state : null;

  return (
    <section ref={root} id="book" className={`${section.section} ${styles.book}`} aria-labelledby="book-title">
      <Heading id="book-title" kicker={b.kicker} title={b.title} intro={b.intro} />

      <div className={styles.photo} data-reveal="clip">
        <Photo pic={b.photo} alt={b.photoAlt} width={1600} height={800} sizes="100vw" />
      </div>

      <div className={styles.grid}>
        <div className={styles.panel} data-reveal="up" data-panel>
          {done ? (
            <Done booking={done} headingRef={doneRef} onAgain={again} />
          ) : (
            <form className={styles.form} onSubmit={submit} aria-busy={pending}>
              <label className={styles.field}>
                <span>{f.name}</span>
                <input name="name" autoComplete="name" required minLength={2} maxLength={80} aria-invalid={invalid("name")} />
                {error("name")}
              </label>
              <label className={styles.field}>
                <span>{f.phone}</span>
                <input
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder={f.phoneHint}
                  maxLength={24}
                  required
                  aria-invalid={invalid("phone")}
                  onChange={(e) => e.currentTarget.setCustomValidity(phoneOk(e.currentTarget.value) ? "" : f.errors.phone)}
                />
                {error("phone")}
              </label>

              <fieldset className={styles.what}>
                <legend>{f.what}</legend>
                {f.whatOptions.map((o, k) => (
                  <label key={o}>
                    <input type="radio" name="what" value={o} defaultChecked={k === 0} />
                    <span>{o}</span>
                  </label>
                ))}
                {error("what")}
              </fieldset>

              <div className={styles.row}>
                <label className={styles.field}>
                  <span>{f.date}</span>
                  <input ref={dateRef} name="date" type="date" required aria-invalid={invalid("date", "closed")} onChange={(e) => pickDay(e.currentTarget)} />
                  {error("closed", "date")}
                </label>
                <label className={styles.field}>
                  <span>{f.time}</span>
                  <select name="time" required value={time} onChange={(e) => setTime(e.currentTarget.value)} aria-invalid={invalid("time", "past")}>
                    <option value="" disabled>
                      --:--
                    </option>
                    {allSlots.map((t) => (
                      <option key={t} disabled={!open.includes(t)}>
                        {t}
                      </option>
                    ))}
                  </select>
                  {error("past", "time")}
                </label>
              </div>

              {/* only bots fill this in */}
              <label className={styles.trap} aria-hidden>
                Leave empty
                <input name="optere_check" tabIndex={-1} autoComplete="off" defaultValue="" />
              </label>

              <button type="submit" className={styles.submit} disabled={pending}>
                {pending ? f.sending : f.submit}
              </button>
              <small className={styles.concept}>{b.done.concept}</small>

              {problem && (
                <p className={styles.note} role="status">
                  {f[problem.status]}{" "}
                  <a href={whatsappHref(problem.values)} target="_blank" rel="noopener noreferrer">
                    {f.sendOnWhatsapp} →
                  </a>
                </p>
              )}
            </form>
          )}
        </div>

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
              <Photo pic={b.visit.photo} alt={b.visit.photoAlt} width={1000} height={750} sizes="(max-width: 820px) 50vw, 20vw" />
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

function Done({ booking, headingRef, onAgain }: { booking: Booking; headingRef: Ref<HTMLHeadingElement>; onAgain: () => void }) {
  const d = b.done;

  const download = () => {
    const url = URL.createObjectURL(new Blob([toIcs(booking)], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `optere-${booking.ref}.ics`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className={`${styles.form} ${styles.done}`} role="status">
      <span className={styles.tick} aria-hidden>
        <svg viewBox="0 0 24 24" width="22" height="22">
          <path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <h3 ref={headingRef} tabIndex={-1}>
        {d.title}
      </h3>
      <dl className={styles.summary}>
        <div>
          <dt>{f.what}</dt>
          <dd>{booking.what}</dd>
        </div>
        <div>
          <dt>{f.date}</dt>
          <dd>
            {longDate(booking.date)}, {booking.time}
          </dd>
        </div>
        <div>
          <dt>{f.name}</dt>
          <dd>
            {booking.name} · {booking.phone}
          </dd>
        </div>
        <div>
          <dt>{d.ref}</dt>
          <dd>{booking.ref}</dd>
        </div>
      </dl>
      <p>{d.text}</p>
      <div className={styles.actions}>
        <button type="button" className={styles.submit} onClick={download}>
          {d.calendar}
        </button>
        <a href={whatsappHref({ ...booking, what: `${booking.what} (${booking.ref})` })} target="_blank" rel="noopener noreferrer">
          {d.change} →
        </a>
      </div>
      <button type="button" className={styles.again} onClick={onAgain}>
        {d.another}
      </button>
    </div>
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
