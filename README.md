<img src="assets/icon.svg" width="64" height="64" alt="">

# OPTÈRE

Website for OPTÈRE, a made-up optical shop in Agdal, Rabat. It has 3D glasses built in code, scroll animations, a camera try-on page, fast-loading video reels and a booking form that writes to a Google Sheet.

Built with Next.js 16, React 19, TypeScript, GSAP, Three.js (React Three Fiber) and MediaPipe.

## Run it

```bash
npm install
cp .env.example .env.local   # optional: only needed for bookings, see below
npm run dev
```

Then open http://localhost:3000.

## Pages

| Page | What it is |
| --- | --- |
| `/` | The home page: eye-chart loader, product hero, The Lab (the frame comes apart as you scroll), frames, try-on teaser, the 4 steps, video reels, reviews, book / visit and the footer |
| `/try-on` | Try the 3 frames on your face with the camera, or on an uploaded selfie, and take a photo |
| `/studio` | A tool page to check the 3D frames: turn them, change the colour, take them apart |

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the site on port 3000 |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint |
| `npm run shots` | Renders the 9 hero images from the 3D models (see below) |
| `npm run media` | Turns raw AI images and videos into web files (see below) |

`dev` and `build` first copy the MediaPipe WASM files into `public/mediapipe/wasm/` (git ignores that folder).

## Docs

- [docs/PLAN.md](docs/PLAN.md): the full plan, the decisions and the build order
- [docs/PROMPTS.md](docs/PROMPTS.md): AI image and video prompts
- [docs/BOOKING.md](docs/BOOKING.md): how to connect the booking form to a Google Sheet

## 3D glasses

The 3 frames (Atlas, Midnight, Agdal) are built in code in `src/components/glasses/` (Midnight and Agdal use the shape toolkit in `sdf.ts`, meshed in a Web Worker). To check them, open http://localhost:3000/studio.

The 9 hero images in `public/hero/` are rendered from the same models. After changing a frame, run this with `npm run dev` going in another terminal:

```bash
npm run shots                       # all 9
ONLY=agdal-tortoise npm run shots   # just one
```

It uses your installed Edge or Chrome (set `BROWSER_PATH` to use another browser).

## Try-on

`/try-on` (code in `src/components/try-on/`) finds the face with MediaPipe Face Landmarker and puts the same 3D frames on it, with a size slider and the frame and colour pickers.

- Everything runs in the browser. The model (`public/mediapipe/face_landmarker.task`) and the WASM are served by the site, so no camera image leaves the device.
- No camera, or a blocked one? Upload a selfie instead. Phones too slow for live tracking, or browsers without WebGL, get a clear message with upload or booking.
- The shutter saves a PNG with the frame's name on it, to download or share.
- The home page teaser opens `/try-on?frame=…&colour=…` with the frame picked in the hero.
- Browsers only give camera access on `https://` or `localhost`. To test on a phone, use the deployed site, not your computer's local IP.

## Bookings

The book form sends each booking to a server action, which adds a row to a Google Sheet through a small Apps Script. It needs two values in `.env.local`:

```
BOOKING_SHEET_URL=     # the Apps Script web app URL, ends in /exec
BOOKING_SHEET_SECRET=  # the same password as the script's SECRET property
```

Without them the form offers WhatsApp with the same details instead. The full setup is in [docs/BOOKING.md](docs/BOOKING.md). `.env.local` is not in git; never put these values in a commit.

Links to `/?what=fitting#book` open the form with Fitting already picked.

## Media

Raw images and videos go in `media/raw/`, which git ignores. `npm run media` turns them into:

- photos: `public/media/img/<name>-<width>.avif` and `.webp` (in git)
- reels: `public/media/reels/<name>.webm` and `.mp4`, 720×1280 (not in git; in production they're served from Cloudflare R2), with a `.webp` poster (in git)
- a list of what's done in `src/content/media.json`

Anything not made yet keeps its placeholder, so assets can arrive one at a time. Run `npm run media -- --force` to redo everything.
