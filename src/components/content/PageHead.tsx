import type { ReactNode } from "react";

interface PageHeadProps {
  eyebrow?: string;
  title: string;
  lede?: ReactNode;
  children?: ReactNode;
}

/** Shared top block for inner pages: rule underneath, title left-aligned like a menu header. */
export function PageHead({ eyebrow, title, lede, children }: PageHeadProps) {
  return (
    <header className="wrap page-head">
      {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
      <h1>{title}</h1>
      {lede ? <p className="lede">{lede}</p> : null}
      {children}
    </header>
  );
}
