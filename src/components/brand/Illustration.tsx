import { ILLUSTRATIONS, type IllustrationName } from "@/lib/illustrations";

interface IllustrationProps {
  name: IllustrationName;
  className?: string;
  /** CSS sizes hint for srcset, e.g. "(min-width: 960px) 40vw, 90vw". */
  sizes?: string;
  /** Above-the-fold art loads eagerly; everything else is lazy. */
  isPriority?: boolean;
}

/**
 * Pre-optimised WebP art from public/illustrations (two widths each). A plain <img> with
 * intrinsic width/height keeps layout stable without running the image optimiser on a 1 GB VPS.
 * Decorative: alt is empty because every placement sits next to text that says the same thing.
 */
export function Illustration({ name, className, sizes = "(min-width: 960px) 40vw, 90vw", isPriority = false }: IllustrationProps) {
  const art = ILLUSTRATIONS[name];
  const base = art.dir ? `/illustrations/${art.dir}/${name}` : `/illustrations/${name}`;
  const srcSet = art.files.map((file, index) => `${base}-${file}.webp ${art.widths[index]}w`).join(", ");
  const largest = art.files[art.files.length - 1];
  return (
    // Pre-sized WebP with srcset; next/image would add a runtime optimiser for no gain here.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`${base}-${largest}.webp`}
      srcSet={srcSet}
      sizes={sizes}
      width={art.width}
      height={art.height}
      alt=""
      className={className}
      loading={isPriority ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={isPriority ? "high" : undefined}
    />
  );
}
