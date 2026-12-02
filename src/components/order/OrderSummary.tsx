"use client";

import { useLocale, useTranslations } from "next-intl";
import { formatVnd } from "@/lib/money";
import type { EstimateResult } from "@/lib/pricing";
import type { OrderFormService } from "./OrderForm";

interface OrderSummaryProps {
  service: OrderFormService;
  estimate: EstimateResult;
  dueToday: number;
  submitLabel: string;
  isPending: boolean;
}

function lineLabel(service: OrderFormService, optionKey: string, value: string | number | boolean): string | null {
  const option = service.options.find((item) => item.key === optionKey);
  if (!option) return null;
  if (option.kind === "tier") return option.choices.find((choice) => choice.key === value)?.label ?? null;
  if (option.kind === "quantity") return Number(value) > 0 ? `${option.label}: ${value}` : null;
  return value === true ? option.label : null;
}

export function OrderSummary({ service, estimate, dueToday, submitLabel, isPending }: OrderSummaryProps) {
  const t = useTranslations("order");
  const locale = useLocale();
  const total = estimate.ok ? estimate.total : null;
  const lines = estimate.ok
    ? estimate.lines
        .map((line) => ({ key: line.optionKey, label: lineLabel(service, line.optionKey, line.value), amount: line.amount }))
        .filter((line): line is { key: string; label: string; amount: number } => line.label !== null)
    : [];

  return (
    <aside className="panel summary" aria-live="polite">
      <p className="eyebrow">{t("summaryTitle")}</p>
      {total === null ? (
        <p>{t("summaryQuote")}</p>
      ) : (
        <>
          <p className="summary-total">
            <small className="muted">{t("summaryFrom")} </small>
            {formatVnd(total, locale)}
          </p>
          <div className="summary-lines">
            {service.basePrice ? (
              <div>
                <span>{t("summaryBase")}</span>
                <span className="num">{formatVnd(service.basePrice, locale)}</span>
              </div>
            ) : null}
            {lines.map((line) => (
              <div key={line.key}>
                <span>{line.label}</span>
                <span className="num">{line.amount > 0 ? formatVnd(line.amount, locale) : t("quoteExtra")}</span>
              </div>
            ))}
          </div>
          <div className="summary-due">
            <span>{service.depositPercent >= 100 ? t("summaryFull") : t("summaryDeposit", { percent: service.depositPercent })}</span>
            <strong className="num">{formatVnd(dueToday, locale)}</strong>
          </div>
          <p className="hint">{t("summaryNote")}</p>
        </>
      )}
      <button type="submit" className="btn btn-primary" disabled={isPending}>
        {submitLabel}
      </button>
      {dueToday > 0 ? <p className="hint">{t("secureNote")}</p> : null}
    </aside>
  );
}
