# OPTÈRE: build plan

Status: **confirmed 2026-12-26, building**. Steps 1 (setup), 2 (3D glasses + hero images), 3 (loader + hero) and 4 (The Lab) are done. Step 5 (sections 3–9) is built: frames grid, try-on teaser, 4 steps, video reels, reviews, book / visit and footer. Step 7: the booking form saves to a Google Sheet through a server action + Apps Script (docs/BOOKING.md), and falls back to WhatsApp when the Sheet isn't set up or fails. Step 6: the `npm run media` script is built; the site shows the Pexels placeholders until the AI files from PROMPTS.md are made. Step 8: `/try-on` is built (camera or uploaded photo, 3D glasses on the face, photo to download or share, linked from the menu and the try-on teaser).
Every decision below came from the grilling session (Q1–Q27).

## 1. What it is

- **OPTÈRE**: a made-up optical shop in **Rabat**. The site is both a portfolio piece and a showcase for the shop (Q1: a + c).
- Visitors **book an eye test or visit the shop**. There is no online checkout in v1.
- English only, with all text kept in one file (`src/content/site.ts`) so French and Arabic can be added later (Q10).

## 2. Stack

| Part | Choice |
|---|---|
| Framework | Next.js 16 (App Router) + React 19 + TypeScript |
| Animation | GSAP + ScrollTrigger + SplitText (with the installed GSAP skills) |
| 3D | Three.js through React Three Fiber + drei. The 3D code loads only near The Lab and on `/try-on` |
| Face tracking | MediaPipe Face Landmarker, on `/try-on` only |
| Hosting | Vercel (site) + Cloudflare R2 (videos) |
| Media | `npm run media`: an ffmpeg + sharp script that turns raw files into web versions |
| Fonts | Self-hosted with `next/font`: a clean sans (Inter) + an italic serif for accent words (Instrument Serif) |

## 3. Speed rules (Q6)

1. The first screen is **≤ 1.5 MB** and shows in **< 2.5 s (LCP)** on a 4G phone.
2. Nothing heavy loads before the visitor scrolls near it. Three.js loads on the first scroll (the hero is exactly one screen, so The Lab is always 1 screen away), never with the first screen.
3. Videos use `muted loop playsinline preload="none"` with a poster image, play only while visible (IntersectionObserver), are 720p and ≤ 1.5 MB each, and come in two formats: AV1/WebM + an H.264 MP4 fallback.
4. At most 1–2 videos play at once. In the reels carousel, only the centred one plays.
5. With reduced motion or Save-Data on, visitors get still images instead of video and simple fades instead of animation.
6. Videos are kept out of git: they live in `media/` (ignored by git) during development and in R2 in production. The placeholder reels are made by hand with ffmpeg into `public/media/reels/` (also ignored, AV1 WebM + H.264 MP4, 720×1280, 6 s, 0.2–0.6 MB each); their posters are in `public/placeholder/reels/` and are in git, so a fresh copy of the site shows posters until the videos are added.
7. One script, `npm run media` (`scripts/media.mjs`), makes every size, format and poster from `media/raw/`:
   - photos → `public/media/img/<name>-<width>.avif` + `.webp` (widths = shown size × 2), in git, shown by `<Photo>` as a `<picture>` with srcset;
   - reels → `public/media/reels/<name>.webm` + `.mp4` (720×1280, ≤ 8 s, ≤ 30 fps, 8-bit, no sound, quality lowered until ≤ 1.5 MB; not in git) and a `.webp` poster from frame 0 (in git);
   - `src/content/media.json` lists what is done. Anything not in it keeps its `/placeholder` file, so the AI files can arrive one at a time.

## 4. The 3D glasses (Q11, Q16, Q18, Q19)

- **Built in code.** Every part is a separate piece that can move on its own (frame or brows, lenses, arms, hinges and screws, nose pads, plus side shields, springs and tips on Midnight, and rims and rivets on Agdal). Each frame lists its own parts in `src/components/glasses/models/`.
- **3 frames × 3 colours:**

| Name | Shape | Colours |
|---|---|---|
| Atlas | Round, thin metal | Silver, gold, black |
| Midnight | Metal sunglasses with side shields, spring hinges, knurled screws (ported from the "Midnight sunglasses" file the user supplied) | Steel + ocean lens, gold + amber lens, black + smoke lens |
| Agdal | Browline: acetate brows on a thin metal rim, rivets, metal bridge | Tortoise + gold, black + silver, olive + gunmetal |

- **Hero images are still shots of the same 3D model** (9 transparent WebP images, ~40–60 KB each), so the hero needs no WebGL (Q20). `npm run shots -- lab` renders the same 9 taken apart (`public/lab/`), for The Lab's still version.
- Weak phones and devices without WebGL get a still image instead of the 3D.
- Midnight and Agdal are built from smooth distance-field shapes in a Web Worker: about 1–2 s on a laptop (headless test), checked in a production build (the worker starts, no main-thread fallback). The Lab starts building its frame on the first scroll and shows the hero picture until it is ready (~1.4 s for Atlas in a production build). If phones turn out slow, bake the shapes into small files instead.

## 5. Pages and sections

### `/` (home)
0. **Loader:** an eye chart that comes into focus, with a 000→100 counter, then an iris reveal. ≤ 1.5 s, shown only on the first visit, skipped with reduced motion (Q21).
1. **Hero:** one frame in the centre, a huge blurred name behind it, prev/next arrows, colour dots, and a "Book a fitting" bar (Q4 a).
2. **The Lab:** a pinned section where the frame’s parts come apart as you scroll (they differ per frame: e.g. Midnight has side shields, spring hinges, screws and tips; Agdal has brows, rims, rivets and screws), with labels appearing one by one, then a slow turn and the glasses closing back up (Q16).
   - Decided in the step-4 grill: shows the frame and colour picked in the hero · about 3 screens of scroll, pinned (CSS sticky) · light cream-deep background `#E2DBCF` with deep olive labels and button `#2E3322` (changed from forest + lime after a colour comparison) · small "The Lab" + big "Built to come apart" · one label at a time (name + note of 8 words at most, text in `site.ts`) with a line to the part and a `03 / 07` counter · after the turn the arms fold, then a "See all frames" button (to `#frames`) · drag left/right turns it and it eases back on release (to be tested; change it if it feels wrong) · phones get the same 3D at DPR 1 · reduced motion, Save-Data, no WebGL or low memory get the still picture with a numbered list.
3. **Frames grid** (`#frames`, cream): 6 cards (Atlas, Midnight, Agdal + Aviator, Square, Clear Round) that rise in one after another. On hover, the photo zooms and the colour dots appear. No hover video, to stay light.
   - Decided in the step-5 grill: 3 per row on desktop, 2 on phones · each card is a portrait photo, name, price, shape and colour dots (on hover with a mouse, always on touch) · the 3 frames with a 3D model also show a straight-on cut-out of it (`public/front/`, `npm run shots -- front`) and clicking them switches the hero (and The Lab) to that frame and scrolls back up · the other 3 carry an "In store" badge and link to `#book` · placeholder prices: Aviator 1 490, Square 1 190, Clear Round 1 090 MAD.
4. **Try-on teaser** (forest): a face inside a phone, a quick lime "scan" of face points, then the frame picked in the hero drops onto the eyes (front cut-out, placed by numbers in `site.ts`: eye midpoint, width, tilt). The button says "Coming soon" until `/try-on` exists (step 8), with a privacy line.
5. **4 steps** (cream): a line draws itself (left to right on desktop, top to bottom on phones) from Eye test to Pick frame + lenses, Made in our lab, Ready in 48 h. Each step is a round photo, a number and a short line, shown when the line reaches it.
6. **Video reels** (forest): 5 vertical clips in a carousel. Only the centred one plays; the others show their poster. Arrows + drag on desktop, swipe with snap on phones. Each clip has a "Wearing Agdal · Tortoise" tag that switches the hero.
7. **Reviews** (cream deep): 4 cards sliding slowly (pause on hover), stars that fill in, "4.9 / 5 from our clients" with no review count and no Google logo. Moroccan names, text written by Claude and reviewed by the owner.
8. **Book / visit** (cream, `#book` for the form and `#visit` for the address part): opens with the group photo (the old "CTA band"). A booking form (name, phone, what for: eye test / fitting / repair, date with no Sundays or past days, time every 30 min 10:00–19:30) next to a WhatsApp button, plus the address, opening hours and our own SVG map of Agdal with an "Open in Google Maps" link (Q15, Q24). Step 5 builds the look; sending, the success message and the final map are step 7.
9. **Footer** (forest): a big OPTÈRE logo with letters rising, and the 3 frames (our 3D cut-outs) on a stepped CSS stand rising up. Address, hours, WhatsApp, menu links, Instagram, © 2026, and "A concept project. OPTÈRE is not a real shop."

Order changed in the step-5 grill: Reels now come before Reviews, so two dark sections never touch and the reviews sit right above the booking form. Every section uses the same entrance (`src/lib/reveal.ts`): headings rise line by line, photos uncover from the bottom, cards rise one after another; reduced motion gets simple fades.

### `/try-on` (Q13, Q23)
- The camera shows the same 3D glasses on the face. Visitors can switch frame and colour, take a photo and download it.
- Everything runs on the visitor's device and no photo is sent anywhere. The page says so.
- With no camera or no permission, the visitor can upload a selfie instead.

Decided in the step-8 grill (2026-12-28):
- The camera opens only when the visitor taps **Open camera**, on a start screen with the privacy line.
- MediaPipe Face Landmarker runs from this site: the model is in `public/mediapipe/` (in git), the WASM is copied from node_modules by `scripts/mediapipe.mjs` before `dev` and `build`. No Google CDN. GPU first, CPU if not.
- The 3D glasses follow the head (turn, nod, tilt) and size themselves from the face width, with a **Size** slider (85–115 %) on top for faces where the automatic fit is off. Fit numbers: `FIT` in `src/components/try-on/FaceGlasses.tsx`.
- An invisible squarish head hides the far arm; a One Euro filter keeps the glasses steady.
- On cream-deep. Frames are picked by their picture (the front cut-outs in `public/front/`). Phone: the camera on top, the picker in a cream sheet under it. Desktop: 4:3 camera with the picker beside it. Mirrored like a mirror, photo included.
- First frame: `?frame=` and `?colour=` from the link, otherwise Atlas · Silver. The picker shows name, shape and price.
- Built in batch 2: photo (PNG with a small OPTÈRE logo and the frame's name; Download, and Share where the phone supports it), selfie upload (with a "no face found" message), the teaser button becoming "Try them on" → `/try-on?frame=…`, **Try on** in the menu, "Like it? Book a fitting" with Fitting picked (`/?what=fitting#book`), and a message with Upload + Book on phones that can't run it (too slow: tracking over 250 ms a frame; no 3D at all: Book only).

## 6. Shop details (Q24)

- 18 Avenue Fal Ould Oumeir, Agdal, Rabat (made-up number)
- Mon–Sat 10:00–20:00
- WhatsApp `+212 6XX XXX XXX` (placeholder)
- The booking form shows a success message. It's ready to connect to email or a database later.

## 7. Look (Q9)

- Warm cream background `#ECE7DF`, sage-green accents, a lime button `#C8E66B`, a dark forest-green footer `#1F3326`
- Italic serif accent words inside headings ("Frames for however *you see* the world")

## 8. Build order

1. Set up the project, colours and fonts, and add `.gitignore` for `media/`
2. Build the 3D glasses in code (3 frames × 3 colours) and render the 9 hero images
3. Loader + hero
4. The Lab
5. Sections 3–9 with placeholders: free stock photos and videos from Pexels (free license, no credit needed) in `public/placeholder/`, swapped out at step 6. Built in 3 batches with screenshots: frames + try-on · steps + reels + reviews · book + footer
6. The `npm run media` script, then swap in the AI images and videos (see `PROMPTS.md`). Script done and tested on the placeholders; the AI files are still to be made
7. Booking form + WhatsApp + map. Done: Google Sheet via Apps Script (no emails), half-hour slots in Casablanca time, honeypot + a per-visitor limit, a "booked" panel with an .ics file, WhatsApp as the fallback; the drawn map stays (no Google Maps embed)
8. `/try-on` ✓ (batch 1: camera, face tracking, glasses on the face, picker; batch 2: photo, upload, links, old phones)
9. Speed check (Lighthouse on mobile), then deploy to Vercel + R2
