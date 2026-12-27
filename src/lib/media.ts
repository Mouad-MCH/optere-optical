import list from "@/content/media.json";

/**
 * A photo from docs/PROMPTS.md. Until `npm run media` has made it, the site shows `fallback`
 * (the Pexels placeholder), so the AI files can arrive one at a time.
 */
export type Pic = { name: string; fallback: string };

const photos: Record<string, { widths: number[]; ratio: number }> = list.photos;
const reels: Record<string, { hash: string }> = list.reels;

export const pic = (name: string, fallback: string): Pic => ({ name, fallback });

/** the web versions of a photo, or null while it is still a placeholder */
export function photoFiles(p: Pic) {
  const done = photos[p.name];
  if (!done) return null;
  const set = (ext: string) => done.widths.map((w) => `/media/img/${p.name}-${w}.${ext} ${w}w`).join(", ");
  const largest = done.widths.at(-1)!;
  return {
    avif: set("avif"),
    webp: set("webp"),
    src: `/media/img/${p.name}-${largest}.webp`,
    width: largest,
    height: Math.round(largest / done.ratio),
  };
}

/** a reel's poster: frame 0 of the processed clip, or the placeholder still */
export const reelPoster = (id: string) => (reels[id] ? `/media/reels/${id}.webp` : `/placeholder/reels/${id}.webp`);
