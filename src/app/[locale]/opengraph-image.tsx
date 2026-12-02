import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { getTranslations } from "next-intl/server";
import { ARROW_PATH, LOOP_PATH } from "@/components/brand/logo-paths";

export const alt = "VINTA";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Brand tokens (globals.css can't reach the OG renderer).
const INK = "#1E1424";
const RASPBERRY = "#C8174F";
const BLUSH = "#FBE9EF";
// Fontsource ships Lexend split by unicode subset; each gets its own family so Satori falls back per glyph.
const FONT_SUBSETS = [
  { name: "LexendVi", file: "lexend-vietnamese-700-normal.woff" },
  { name: "LexendLatin", file: "lexend-latin-700-normal.woff" },
  { name: "LexendExt", file: "lexend-latin-ext-700-normal.woff" },
];
const FONT_STACK = FONT_SUBSETS.map((subset) => subset.name).join(", ");
const FONT_DIR = path.join(process.cwd(), "src", "assets", "fonts");

async function loadFonts() {
  return Promise.all(
    FONT_SUBSETS.map(async ({ name, file }) => ({
      name,
      data: await readFile(path.join(FONT_DIR, file)),
      weight: 700 as const,
      style: "normal" as const,
    })),
  );
}

export default async function OpengraphImage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  const stroke = { fill: "none", stroke: RASPBERRY, strokeWidth: 9, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: BLUSH, fontFamily: FONT_STACK }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1, padding: 72, background: INK, color: BLUSH }}>
          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <svg width="150" height="88" viewBox="1.5 29.19 91 53.31">
              <path d={LOOP_PATH} {...stroke} />
              <path d={ARROW_PATH} {...stroke} />
            </svg>
            <span style={{ fontSize: 72, letterSpacing: 6 }}>VINTA</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <span style={{ fontSize: 58, lineHeight: 1.15, maxWidth: 820 }}>{t("ogTitle")}</span>
            <span style={{ fontSize: 30, color: RASPBERRY, background: BLUSH, padding: "8px 20px", borderRadius: 999, alignSelf: "flex-start" }}>
              vinta.store
            </span>
          </div>
        </div>
        <div style={{ display: "flex", width: 90, background: RASPBERRY }} />
      </div>
    ),
    { ...size, fonts: await loadFonts() },
  );
}
