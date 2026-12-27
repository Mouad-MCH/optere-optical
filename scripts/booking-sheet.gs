// OPTÈRE booking → Google Sheet. Paste this into the Sheet's Extensions → Apps Script.
// Setup, step by step: docs/BOOKING.md. The password lives in Project Settings → Script
// properties as SECRET (the same value as BOOKING_SHEET_SECRET in .env.local), never in this file.

const SHEET = "Bookings";
const HEADERS = ["Received", "Ref", "Name", "Phone", "What", "Date", "Time", "Status"];
const TZ = "Africa/Casablanca";
/** at most LIMIT bookings per visitor in WINDOW seconds */
const LIMIT = 5;
const WINDOW = 10 * 60;

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    const secret = String(PropertiesService.getScriptProperties().getProperty("SECRET") || "").trim();
    // "no-secret": the SECRET script property is missing in this project; "auth": it holds another value
    if (!secret) return reply({ ok: false, error: "no-secret" });
    if (!d || String(d.secret || "").trim() !== secret) return reply({ ok: false, error: "auth" });

    const fields = ["ref", "name", "phone", "what", "date", "time"].map((k) => String(d[k] || "").slice(0, 100));
    if (fields.some((v) => !v)) return reply({ ok: false, error: "missing" });

    const cache = CacheService.getScriptCache();
    const key = "v:" + String(d.visitor || "unknown").slice(0, 40);

    // one booking at a time, so two at once can't take the same row or slip past the limit
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const count = Number(cache.get(key) || 0);
      if (count >= LIMIT) return reply({ ok: false, error: "limited" });

      const sheet = bookingsSheet();
      const last = sheet.getLastRow();

      // the same booking sent twice (a retry after a timeout) is saved once
      if (last > 1) {
        const refs = sheet.getRange(2, 2, last - 1, 1).getDisplayValues().map((r) => r[0]);
        if (refs.indexOf(fields[0]) !== -1) return reply({ ok: true, duplicate: true });
      }

      const row = [Utilities.formatDate(new Date(), TZ, "yyyy-MM-dd HH:mm")].concat(fields, ["New"]).map(asText);
      if (last === sheet.getMaxRows()) sheet.insertRowAfter(last); // the grid is full: make room
      const range = sheet.getRange(last + 1, 1, 1, row.length);
      range.setNumberFormat("@"); // plain text: no dates, times or numbers guessed
      range.setValues([row]);
      SpreadsheetApp.flush(); // write now, before the next booking reads the last row

      cache.put(key, String(count + 1), WINDOW);
      return reply({ ok: true });
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    console.error(err);
    // only the site's server reads this reply; it logs the detail as [booking]
    return reply({ ok: false, error: "server", detail: String(err).slice(0, 200) });
  }
}

/** The Bookings tab, made with its header row the first time. */
function bookingsSheet() {
  // a script opened from the sheet (Extensions → Apps Script) knows its sheet; one made at
  // script.google.com needs the sheet's ID in the SHEET_ID script property
  const id = String(PropertiesService.getScriptProperties().getProperty("SHEET_ID") || "").trim();
  const book = SpreadsheetApp.getActiveSpreadsheet() || (id ? SpreadsheetApp.openById(id) : null);
  if (!book) throw new Error("no sheet: add the SHEET_ID script property (the part of the sheet's link between /d/ and /edit)");
  const sheet = book.getSheetByName(SHEET) || book.insertSheet(SHEET);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
  }
  return sheet;
}

/** Run once from the editor (Run → setup): asks for access to the sheet and makes the Bookings tab. */
function setup() {
  const sheet = bookingsSheet();
  const secret = PropertiesService.getScriptProperties().getProperty("SECRET");
  console.log("Bookings tab ready in: " + sheet.getParent().getName());
  console.log(secret ? "SECRET is set (" + secret.trim().length + " characters)" : "SECRET is missing: add it in Project Settings → Script properties");
}

/** a value starting with = + - @ would be read as a formula (a +212 phone, or a trick): keep it as text */
function asText(v) {
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
