import type { ReactNode } from "react";

interface PaymentShellProps {
  eyebrow: string;
  title: string;
  body: string;
  code?: string;
  isDone?: boolean;
  children: ReactNode;
}

/** Shared frame for the payment return pages (success, pending, cancelled, not found). */
export function PaymentShell({ eyebrow, title, body, code, isDone = false, children }: PaymentShellProps) {
  return (
    <section className={isDone ? "section block-blush" : "section"}>
      <div className="wrap narrow stack-lg" role="status" aria-live="polite">
        {code ? (
          <div>
            <p className="eyebrow">{eyebrow}</p>
            <p className="order-code">{code}</p>
          </div>
        ) : null}
        <h1>{title}</h1>
        <p className="lede">{body}</p>
        <div className="btn-row">{children}</div>
      </div>
    </section>
  );
}
