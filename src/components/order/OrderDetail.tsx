import { getTranslations } from "next-intl/server";
import { formatDate, formatDateTime } from "@/lib/localize";
import { formatVnd } from "@/lib/money";
import { listOrderEvents, listPaymentsForOrder, parseSelections } from "@/server/orders";
import { amountDue } from "@/server/payments/service";
import type { Order } from "@/server/db/schema";
import { PayButton } from "./OrderActions";

interface OrderDetailProps {
  order: Order;
  locale: string;
}

function selectionText(locale: string, value: string | number | boolean, valueLabel: { vi: string; en: string } | null): string {
  if (valueLabel) return locale === "en" ? valueLabel.en : valueLabel.vi;
  if (typeof value === "boolean") return value ? "✓" : "–";
  return String(value);
}

export async function OrderDetail({ order, locale }: OrderDetailProps) {
  const t = await getTranslations("lookup");
  const ts = await getTranslations("status");
  const tp = await getTranslations("paymentStatus");
  const tk = await getTranslations("paymentKind");
  const due = amountDue(order);
  const selections = parseSelections(order).filter((line) => line.value !== false && line.value !== 0);
  const paymentRows = listPaymentsForOrder(order.id);
  const events = listOrderEvents(order.id);
  const money = (amount: number | null) => (amount === null ? t("quotePending") : formatVnd(amount, locale));

  return (
    <div className="split-wide">
      <div className="stack-lg">
        <div className="stack">
          <p className="eyebrow">{t("code")}</p>
          <p className="order-code">{order.code}</p>
          <p>
            <span className={`status status-${order.status}`}>{ts(order.status)}</span>
          </p>
        </div>
        <dl className="summary-lines">
          <div>
            <dt>{t("service")}</dt>
            <dd>{order.serviceName}</dd>
          </div>
          <div>
            <dt>{t("createdAt")}</dt>
            <dd>{formatDate(order.createdAt, locale)}</dd>
          </div>
          <div>
            <dt>{t("estimate")}</dt>
            <dd className="num">{money(order.estimatedPrice)}</dd>
          </div>
          <div>
            <dt>{t("quoted")}</dt>
            <dd className="num">{money(order.quotedPrice)}</dd>
          </div>
          <div>
            <dt>{t("paid")}</dt>
            <dd className="num">{formatVnd(order.paidAmount, locale)}</dd>
          </div>
        </dl>

        <section className="stack" aria-labelledby="selections-title">
          <h2 id="selections-title" className="group-title">
            {t("selections")}
          </h2>
          {selections.length === 0 ? (
            <p className="muted">{t("selectionsEmpty")}</p>
          ) : (
            <ul className="summary-lines">
              {selections.map((line) => (
                <li key={line.optionKey}>
                  <span>{locale === "en" ? line.label.en : line.label.vi}</span>
                  <span>{selectionText(locale, line.value, line.valueLabel)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="stack" aria-labelledby="payments-title">
          <h2 id="payments-title" className="group-title">
            {t("payments")}
          </h2>
          {paymentRows.length === 0 ? (
            <p className="muted">{t("noPayments")}</p>
          ) : (
            <ul className="summary-lines">
              {paymentRows.map((payment) => (
                <li key={payment.id}>
                  <span>
                    {tk(payment.kind)} · {formatDateTime(payment.createdAt, locale)}
                  </span>
                  <span className="btn-row">
                    <span className="num">{formatVnd(payment.amount, locale)}</span>
                    <span className={`status status-${payment.status}`}>{tp(payment.status)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="stack" aria-labelledby="history-title">
          <h2 id="history-title" className="group-title">
            {t("history")}
          </h2>
          <ol className="timeline">
            {events.map((event) => (
              <li key={event.id}>
                <strong>{ts(event.toStatus as Order["status"])}</strong>
                <span className="muted"> · {formatDateTime(event.createdAt, locale)}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <aside className="panel summary">
        <p className="eyebrow">{t("due")}</p>
        {due ? (
          <>
            <p className="summary-total">{formatVnd(due.amount, locale)}</p>
            <p className="muted">{tk(due.kind)}</p>
            <PayButton orderCode={order.code} label={t("payNow", { amount: formatVnd(due.amount, locale) })} />
          </>
        ) : (
          <p>{order.quotedPrice === null && order.status !== "cancelled" ? t("quotePending") : "–"}</p>
        )}
      </aside>
    </div>
  );
}
