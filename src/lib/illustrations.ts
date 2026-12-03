/**
 * Generated sticker art in public/illustrations. Root files: Cloudflare Workers AI (FLUX.2 klein 9b);
 * scene/ files: local FLUX.2 klein 4B via ComfyUI, cut out with BiRefNet (MIT). width/height are the
 * intrinsic size of the source; widths are real pixel widths per file, files the size suffixes in names.
 */
export const ILLUSTRATIONS = {
  "hero-scene": { width: 1529, height: 474, widths: [800, 1529], files: [800, 1600], dir: "" },
  "cat-ai": { width: 581, height: 488, widths: [360, 581], files: [360, 720], dir: "" },
  "cat-operations": { width: 645, height: 474, widths: [360, 645], files: [360, 720], dir: "" },
  "cat-infrastructure": { width: 616, height: 473, widths: [360, 616], files: [360, 720], dir: "" },
  "contact-scene": { width: 1029, height: 489, widths: [480, 960], files: [480, 960], dir: "" },
  "not-found": { width: 767, height: 634, widths: [400, 767], files: [400, 800], dir: "" },
  "hero-bg": { width: 1536, height: 864, widths: [960, 1536], files: [960, 1600], dir: "scene" },
  "bg-night": { width: 1536, height: 864, widths: [960, 1536], files: [960, 1600], dir: "scene" },
  "bg-road": { width: 1536, height: 1024, widths: [960, 1536], files: [960, 1600], dir: "scene" },
  "ma-wave": { width: 624, height: 929, widths: [240, 480], files: [240, 480], dir: "scene" },
  "ma-sign": { width: 598, height: 928, widths: [240, 480], files: [240, 480], dir: "scene" },
  "ma-celebrate": { width: 668, height: 1027, widths: [240, 480], files: [240, 480], dir: "scene" },
  "ma-point": { width: 702, height: 929, widths: [240, 480], files: [240, 480], dir: "scene" },
  "ma-laptop": { width: 628, height: 925, widths: [240, 480], files: [240, 480], dir: "scene" },
  "ground-band": { width: 1908, height: 193, widths: [960, 1908], files: [960, 1920], dir: "scene" },
  "bg-sky": { width: 1920, height: 640, widths: [960, 1920], files: [960, 1920], dir: "scene" },
  "bg-market": { width: 1920, height: 960, widths: [960, 1920], files: [960, 1920], dir: "scene" },
} as const;

export type IllustrationName = keyof typeof ILLUSTRATIONS;

export type MascotPose = "wave" | "sign" | "celebrate" | "point" | "laptop";
