/**
 * Generated sticker art in public/illustrations (Cloudflare Workers AI, FLUX.2 klein, cut out and
 * exported by art-src/process.mjs). width/height are the intrinsic size of the largest file;
 * widths are the real pixel widths of each file, files are the size suffixes in the file names.
 */
export const ILLUSTRATIONS = {
  "hero-scene": { width: 1529, height: 474, widths: [800, 1529], files: [800, 1600] },
  "cat-ai": { width: 581, height: 488, widths: [360, 581], files: [360, 720] },
  "cat-operations": { width: 645, height: 474, widths: [360, 645], files: [360, 720] },
  "cat-infrastructure": { width: 616, height: 473, widths: [360, 616], files: [360, 720] },
  "contact-scene": { width: 1029, height: 489, widths: [480, 960], files: [480, 960] },
  "not-found": { width: 767, height: 634, widths: [400, 767], files: [400, 800] },
} as const;

export type IllustrationName = keyof typeof ILLUSTRATIONS;
