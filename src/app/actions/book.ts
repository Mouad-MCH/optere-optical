"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { validate, type BookState } from "@/lib/booking";

/**
 * Sends a booking to the Google Sheet through its Apps Script (scripts/booking-sheet.gs).
 * Needs BOOKING_SHEET_URL and BOOKING_SHEET_SECRET (see .env.example); without them the form
 * offers WhatsApp instead. Everything is checked again here: the browser can be skipped.
 */
export async function bookVisit(_prev: BookState, form: FormData): Promise<BookState> {
  const { values, errors } = validate(
    { name: form.get("name"), phone: form.get("phone"), what: form.get("what"), date: form.get("date"), time: form.get("time") },
    new Date(),
  );

  // the hidden field only bots fill in; a real person who hits it still gets the WhatsApp way
  if (form.get("optere_check")) return { status: "failed", values };
  if (errors.length) return { status: "invalid", errors, values };

  const url = process.env.BOOKING_SHEET_URL;
  const secret = process.env.BOOKING_SHEET_SECRET;
  if (!url || !secret) return { status: "unavailable", values };
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(url)) {
    // easy to paste the sheet's own link instead of the web app's
    console.error("[booking] BOOKING_SHEET_URL must be the Apps Script web app URL ending in /exec (docs/BOOKING.md step 5)");
    return { status: "unavailable", values };
  }

  // same details = same ref, so a retry after a timeout never makes a second row
  const key = [values.name.toLowerCase(), values.phone.replace(/\D/g, ""), values.what, values.date, values.time].join("|");
  const ref = "OPT-" + createHash("sha256").update(key).digest("hex").slice(0, 10).toUpperCase();

  // the sheet counts tries per visitor; it only ever sees a salted hash of the IP
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const visitor = createHash("sha256").update(`${secret}:${ip}`).digest("hex").slice(0, 24);

  const signal = AbortSignal.timeout(10_000); // for both tries together
  const send = () =>
    fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ secret, ref, visitor, ...values }),
      redirect: "follow",
      cache: "no-store",
      signal,
    });

  try {
    // a failed connection is tried once more; the ref makes sure it can't become two rows
    const res = await send().catch((err) => {
      if (signal.aborted) throw err;
      console.warn("[booking] retrying after:", err instanceof Error ? (err.cause ?? err.message) : err);
      return send();
    });
    // Apps Script can answer 200 with an HTML error page: only {"ok":true} counts
    const reply: unknown = await res.json().catch(() => null);
    const r = (reply ?? {}) as { ok?: unknown; error?: unknown; detail?: unknown };
    if (r.ok === true) return { status: "done", booking: { ...values, ref } };
    if (r.error === "limited") return { status: "limited", values };
    console.error("[booking] the sheet said no:", r.error ?? `HTTP ${res.status}`, r.detail ?? "");
  } catch (err) {
    console.error("[booking] could not reach the sheet:", err instanceof Error ? (err.cause ?? err.message) : err);
  }
  return { status: "failed", values };
}
