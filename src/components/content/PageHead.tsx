import type { ReactNode } from "react";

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
  if (!art) return <header className="wrap page-head">{text}</header>;
  return (
    <header className="wrap page-head page-head-art">
      <div className="page-head-text">{text}</div>
      <div className="page-head-figure">{art}</div>
    </header>
  );
}
