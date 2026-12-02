import type { CSSProperties } from "react";
import { getTranslations } from "next-intl/server";
import { LogoMark } from "@/components/brand/Logo";

/** Order of appearance; the CSS staggers each bubble by --step. */
const CHAT_SCRIPT = [
  { key: "q1", side: "in" },
  { key: "a1", side: "out" },
  { key: "q2", side: "in" },
  { key: "a2", side: "out" },
] as const;

function stepStyle(step: number): CSSProperties {
  return { "--step": step } as CSSProperties;
}

export async function ChatPhone() {
  const t = await getTranslations("chatDemo");
  return (
    <div className="phone" aria-hidden="true">
      <div className="phone-screen">
        <div className="phone-bar">
          <span className="phone-avatar">
            <LogoMark variant="reverse" className="phone-avatar-mark" title="" />
          </span>
          <span>
            {t("shop")}
            <small>{t("online")}</small>
          </span>
        </div>
        <div className="chat">
          {CHAT_SCRIPT.map(({ key, side }, index) => (
            <p key={key} className={`bubble bubble-${side} scripted`} style={stepStyle(index)}>
              {t(key)}
            </p>
          ))}
          <p className="bubble-meta scripted" style={stepStyle(CHAT_SCRIPT.length)}>
            ✓ {t("meta")}
          </p>
        </div>
      </div>
    </div>
  );
}

export async function SheetPhone() {
  const t = await getTranslations("chatDemo");
  const rows = t.raw("rows") as [string, string, string][];
  return (
    <div className="phone phone-sheet" aria-hidden="true">
      <div className="phone-screen">
        <div className="sheet">
          <div className="sheet-title">
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <rect x="1" y="1" width="14" height="14" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="M1 6h14M1 10.5h14M6 6v9" stroke="currentColor" strokeWidth="1.4" />
            </svg>
            {t("sheetTitle")}
          </div>
          <div className="sheet-row is-head">
            <span>{t("colNo")}</span>
            <span>{t("colCustomer")}</span>
            <span>{t("colTotal")}</span>
          </div>
          {rows.map(([no, customer, total], index) => {
            const isNew = index === rows.length - 1;
            return (
              <div
                key={no}
                className={isNew ? "sheet-row is-new scripted" : "sheet-row"}
                style={isNew ? stepStyle(CHAT_SCRIPT.length + 1) : undefined}
              >
                <span>{no}</span>
                <span>{customer}</span>
                <span className="num">{total}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
