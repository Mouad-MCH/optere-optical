# Booking → Google Sheet

The booking form (`src/components/book/Book.tsx`) sends each booking to a server action
(`src/app/actions/book.ts`). The action checks it again and sends it to a small Apps Script
inside a Google Sheet (`scripts/booking-sheet.gs`), which adds one row.
Without the two settings below, the form offers WhatsApp with the same details instead.

## Set it up (about 10 minutes)

1. Make a new Google Sheet, e.g. "OPTÈRE bookings". The script makes a `Bookings` tab with headers on the first booking.
2. In the Sheet: **Extensions → Apps Script**. Delete what is there, paste all of `scripts/booking-sheet.gs`, save.
3. Make a password: any long random text (for example from a password manager).
4. In Apps Script: **Project Settings** (gear) → **Script properties** → **Add script property**:
   name `SECRET` (exactly that, not `BOOKING_SHEET_SECRET`), value = the password. Save.
   If you made the project at script.google.com instead of from the Sheet, also add `SHEET_ID`: the part of the
   Sheet's link between `/d/` and `/edit`.
   Then pick **setup** next to **Run** and run it once: it asks for access to the Sheet, makes the `Bookings` tab and
   says in the Execution log whether `SECRET` is set.
5. **Deploy → New deployment** → type **Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone**

   Deploy and allow the access it asks for. Google will likely say **"Google hasn't verified this app"**: it is your own
   script, so click **Advanced → Go to … (unsafe)** and allow. Copy the **Web app URL** (ends in `/exec`).
   Opening that URL in a browser shows an error about `doGet`: that's normal, the script only takes bookings.
   It starts with `https://script.google.com/macros/s/`. The sheet's own link (`docs.google.com/spreadsheets/…`)
   won't work: the site then logs `[booking] BOOKING_SHEET_URL must be …` and offers WhatsApp.
6. In the project, copy `.env.example` to `.env.local` and fill in:
   ```
   BOOKING_SHEET_URL=<the /exec URL>
   BOOKING_SHEET_SECRET=<the same password>
   ```
   Restart `npm run dev`. `.env.local` is not in git; never paste these values in a chat or a commit.
7. Send one real booking from the site with the name `=1+1` and a `+212 …` phone, and check the new row:
   both must show exactly as typed (no `2`, no lost `+`, no apostrophe). If an apostrophe shows, delete the
   `asText` step in the script and redeploy. Then delete the test row.

When the site goes live (step 9), add the same two values in Vercel → Project → Settings → Environment Variables.

## Good to know

- **Changing the script:** after editing it, use **Deploy → Manage deployments → Edit → Version: New version**.
  Saving alone doesn't change the live web app; a *new deployment* gives a new URL.
- **What a row holds:** received time (Casablanca), ref (e.g. `OPT-3F9A2C71B0`), name, phone, what for, day, time, status `New`.
  Every cell is set to plain text, and a value starting with `= + - @` gets a leading `'`, so a `+212…` phone or a
  name starting with `=` should stay as written (checked in step 7 of the setup).
- **The same booking twice** (a double click, or a retry after a slow answer) has the same ref and is saved once.
- **Spam:** a hidden field that only bots fill in, and at most 5 bookings per visitor per 10 minutes, counted by the
  script. The visitor is a salted hash of their IP; the IP itself is never stored.
- **Not included:** no emails are sent (we chose the Sheet), and two people can book the same slot: the shop
  confirms each booking by phone or WhatsApp, as the success message says.
- **Times** are always the shop's (Africa/Casablanca), read from the browser and server time-zone data, so
  Morocco's clock changes (e.g. around Ramadan) need no code change. This relies on that data being up to date:
  at step 9, check that a booking made on Vercel shows the right "today" cut-off. The calendar file also writes the
  shop time in its description.
