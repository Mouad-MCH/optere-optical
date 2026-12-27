# OPTÈRE: build plan

Status: **confirmed 2026-12-26, building**. Steps 1 (setup), 2 (3D glasses + hero images), 3 (loader + hero) and 4 (The Lab) are done.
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
6. Videos are kept out of git: they live in `media/` (ignored by git) during development and in R2 in production.
7. One script, `npm run media`, makes every size, format and poster.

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
3. **Frames grid:** 6 cards (Atlas, Midnight, Agdal + Aviator, Square, Clear Round) that rise in one after another. On hover, the photo zooms and the colour dots appear. No hover video, to stay light.
4. **Try-on teaser:** glasses drop onto a face, with a button to `/try-on`.
5. **4 steps:** a line draws itself from Quiz to Frame + lens, The lab, Ships in 48 h.
6. **Reviews:** sliding cards with stars that fill in.
7. **Video reels:** 5 vertical clips in a carousel. Only the centred one plays.
8. **Book / visit:** a booking form (name, phone, date, time) next to a WhatsApp button, plus the address, opening hours and a static map image (Q15, Q24).
9. **Footer:** a big OPTÈRE logo with letters rising, and the glasses on a stand rising up.

### `/try-on` (Q13, Q23)
- The camera shows the same 3D glasses on the face. Visitors can switch frame and colour, take a photo and download it.
- Everything runs on the visitor's device and no photo is sent anywhere. The page says so.
- With no camera or no permission, the visitor can upload a selfie instead.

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
5. Sections 3–9 with placeholders: free stock photos and videos from Pexels (free license, no credit needed), swapped out at step 6
6. The `npm run media` script, then swap in the AI images and videos (see `PROMPTS.md`)
7. Booking form + WhatsApp + map
8. `/try-on`
9. Speed check (Lighthouse on mobile), then deploy to Vercel + R2
