"use client";

import { useTranslations } from "next-intl";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  const t = useTranslations("errorPage");
  return (
    <section className="section">
      <div className="wrap stack-lg">
        <h1>{t("title")}</h1>
        <p className="lede">{t("body")}</p>
        {error.digest ? <p className="mono muted">#{error.digest}</p> : null}
        <div>
          <button type="button" className="btn btn-primary" onClick={reset}>
            {t("retry")}
          </button>
        </div>
      </div>
    </section>
  );
}
