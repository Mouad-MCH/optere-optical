// Booking rules, shared by the form (browser) and the server action, so both check the same way.
// Times are always the shop's: Africa/Casablanca. Morocco moves its clock around Ramadan,
// so the offset is read from Intl instead of being written down.
import { site } from "@/content/site";

export const TZ = "Africa/Casablanca";
/** how far ahead a visit can be booked */
export const DAYS_AHEAD = 90;
/** the first slot today must be at least this many minutes away */
const LEAD_MINUTES = 30;
export const VISIT_MINUTES = 30;

const { from, to, closedDay } = site.shop.open;

export type BookingInput = { name: string; phone: string; what: string; date: string; time: string };
export type Booking = BookingInput & { ref: string };
export type BookingError = "name" | "phone" | "what" | "date" | "closed" | "past" | "time";

export type BookState =
  | { status: "idle" }
  | { status: "done"; booking: Booking }
  | { status: "invalid"; errors: BookingError[]; values: BookingInput }
  /** not connected / something broke / too many tries: the form offers WhatsApp instead */
  | { status: "unavailable" | "failed" | "limited"; values: BookingInput };

/** every half hour from opening to the last slot before closing: 10:00 … 19:30 */
export const allSlots = Array.from({ length: (to - from) * 2 }, (_, k) => toTime(from * 60 + k * 30));

function toTime(m: number) {
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}
const toMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

/** the shop's wall clock at `now`: { date: "2026-12-28", minutes: 615 } */
export function shopNow(now: Date) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(now)
      .map((x) => [x.type, x.value]),
  );
  return { date: `${p.year}-${p.month}-${p.day}`, minutes: Number(p.hour) * 60 + Number(p.minute) };
}

export const addDays = (date: string, n: number) => {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const weekday = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay();
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T12:00:00Z`)) && addDays(s, 0) === s;

/** the slots still free to pick on `date` (all of them on a future open day) */
export function slotsFor(date: string, now: Date) {
  const today = shopNow(now);
  if (!isDate(date) || weekday(date) === closedDay || date < today.date || date > addDays(today.date, DAYS_AHEAD)) return [];
  if (date > today.date) return allSlots;
  return allSlots.filter((t) => toMinutes(t) >= today.minutes + LEAD_MINUTES);
}

/** the first day that still has a slot: today, or the next open day */
export function firstOpenDay(now: Date) {
  let d = shopNow(now).date;
  for (let k = 0; k < 8 && !slotsFor(d, now).length; k++) d = addDays(d, 1);
  return d;
}

export const isClosed = (date: string) => isDate(date) && weekday(date) === closedDay;

const digits = (phone: string) => phone.replace(/\D/g, "").length;
export const phoneOk = (phone: string) => /^\+?[\d\s().-]+$/.test(phone) && digits(phone) >= 9 && digits(phone) <= 15;

type Raw = Record<keyof BookingInput, FormDataEntryValue | null>;

/** cleans the form values and lists what is wrong (empty list = fine) */
export function validate(raw: Raw, now: Date) {
  const text = (v: FormDataEntryValue | null) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "");
  const values: BookingInput = {
    name: text(raw.name).slice(0, 80),
    phone: text(raw.phone).slice(0, 24),
    what: text(raw.what),
    date: text(raw.date),
    time: text(raw.time),
  };
  const errors: BookingError[] = [];
  if (values.name.length < 2) errors.push("name");
  if (!phoneOk(values.phone)) errors.push("phone");
  if (!(site.book.form.whatOptions as readonly string[]).includes(values.what)) errors.push("what");

  const today = shopNow(now).date;
  const dayOk = isDate(values.date) && !isClosed(values.date) && values.date >= today && values.date <= addDays(today, DAYS_AHEAD);
  if (!isDate(values.date)) errors.push("date");
  else if (isClosed(values.date)) errors.push("closed");
  else if (!dayOk) errors.push("date");

  if (!allSlots.includes(values.time)) errors.push("time");
  // a real slot, but already gone today
  else if (dayOk && !slotsFor(values.date, now).includes(values.time)) errors.push("past");

  return { values, errors };
}

/** the moment `date time` happens in Casablanca, as a real Date */
export function shopTimeToDate(date: string, time: string) {
  const [y, m, d] = date.split("-").map(Number);
  const wall = Date.UTC(y, m - 1, d, Number(time.slice(0, 2)), Number(time.slice(3, 5)));
  let guess = wall;
  for (let k = 0; k < 2; k++) {
    const seen = shopNow(new Date(guess));
    const [sy, sm, sd] = seen.date.split("-").map(Number);
    const seenUtc = Date.UTC(sy, sm - 1, sd) + seen.minutes * 60_000;
    guess += wall - seenUtc;
  }
  return new Date(guess);
}

/** a calendar file for the visit (opened by Google, Apple and Outlook calendars) */
export function toIcs(b: Booking) {
  const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\n/g, "\\n");
  const start = shopTimeToDate(b.date, b.time);
  const end = new Date(start.getTime() + VISIT_MINUTES * 60_000);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//OPTERE//Booking//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${b.ref}@optere`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${esc(`${b.what} at ${site.name}`)}`,
    `LOCATION:${esc(site.shop.address)}`,
    `DESCRIPTION:${esc(`Booking ${b.ref}: ${b.what}, ${b.date} at ${b.time} (shop time, Rabat).`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

/** the same details as a WhatsApp message, for when the form can't send */
export const whatsappText = (v: BookingInput) =>
  `Hello ${site.name}, I'd like to book: ${v.what} on ${v.date} at ${v.time}. ${v.name}, ${v.phone}`;

export const whatsappHref = (v?: BookingInput) =>
  v ? `${site.shop.whatsappLink}?text=${encodeURIComponent(whatsappText(v))}` : site.shop.whatsappLink;
