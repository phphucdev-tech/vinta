import type { ReactNode } from "react";
import { Illustration } from "@/components/brand/Illustration";

interface PageHeadProps {
  eyebrow?: string;
  title: string;
  lede?: ReactNode;
  children?: ReactNode;
  /** Decorative art shown beside the heading on wide screens. */
  art?: ReactNode;
}

/** Shared top block for inner pages: rule underneath, title left-aligned like a menu header. */
export function PageHead({ eyebrow, title, lede, children, art }: PageHeadProps) {
  const text = (
    <>
      {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
      <h1>{title}</h1>
      {lede ? <p className="lede">{lede}</p> : null}
      {children}
    </>
  );
  // Every inner page opens on the same hand-drawn sky so the site reads as one illustrated world.
  return (
    <div className="page-head-band">
      <Illustration name="bg-sky" className="scene-bg" sizes="100vw" isPriority />
      {art ? (
        <header className="wrap page-head page-head-art">
          <div className="page-head-text">{text}</div>
          <div className="page-head-figure">{art}</div>
        </header>
      ) : (
        <header className="wrap page-head">{text}</header>
      )}
    </div>
  );
}
