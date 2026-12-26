<img src="assets/icon.svg" width="64" height="64" alt="">

# OPTÈRE

Website for OPTÈRE, a made-up optical shop in Agdal, Rabat. It has 3D glasses built in code, scroll animations, a camera try-on page and fast-loading video reels.

Built with Next.js 16, React 19, TypeScript and GSAP. Three.js (React Three Fiber) and MediaPipe are added in later steps.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Docs

- [docs/PLAN.md](docs/PLAN.md): the full plan and build order
- [docs/PROMPTS.md](docs/PROMPTS.md): AI image and video prompts

Videos and raw media go in `media/`, which git ignores. In production they're served from Cloudflare R2.

## 3D glasses

The 3 frames (Atlas, Midnight, Agdal) are built in code in `src/components/glasses/` (Midnight and Agdal use the shape toolkit in `sdf.ts`, meshed in a Web Worker). To check them, open http://localhost:3000/studio, where you can turn them, change the colour and take them apart.

The 9 hero images in `public/hero/` are rendered from the same model. After changing a frame, run this with `npm run dev` going in another terminal:

```bash
npm run shots                       # all 9
ONLY=agdal-tortoise npm run shots   # just one
```

It uses your installed Edge or Chrome (set `BROWSER_PATH` to use another browser).
