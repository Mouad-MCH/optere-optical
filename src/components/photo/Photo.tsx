import { photoFiles, type Pic } from "@/lib/media";

type Props = {
  pic: Pic;
  alt: string;
  /** how wide it is shown, so the browser picks the right file */
  sizes: string;
  /** the placeholder's size (the made files carry their own) */
  width: number;
  height: number;
  className?: string;
};

/**
 * AVIF with a WebP fallback, in the widths `npm run media` made. next/image with `unoptimized`
 * only gives one file, so this uses a plain <picture>. It is `display: contents` (globals.css),
 * so CSS can treat the <img> as if it sat where the <picture> is.
 */
export function Photo({ pic, alt, sizes, width, height, className }: Props) {
  const files = photoFiles(pic);
  return (
    <picture>
      {files && <source type="image/avif" srcSet={files.avif} sizes={sizes} />}
      {files && <source type="image/webp" srcSet={files.webp} sizes={sizes} />}
      <img
        className={className}
        src={files?.src ?? pic.fallback}
        alt={alt}
        width={files?.width ?? width}
        height={files?.height ?? height}
        loading="lazy"
        decoding="async"
      />
    </picture>
  );
}
