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
