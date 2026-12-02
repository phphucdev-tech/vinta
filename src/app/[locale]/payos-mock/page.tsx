import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { mockCancelAction, mockPayAction } from "@/app/actions/payos-mock";
import { formatVnd } from "@/lib/money";
import { getEnv } from "@/server/env";
import { getOrderById } from "@/server/orders";
import { getPaymentByPayosCode } from "@/server/payments/service";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function PayosMockPage({ params, searchParams }: PageProps<"/[locale]/payos-mock">) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (getEnv().PAYOS_MODE !== "mock") notFound();

  const t = await getTranslations("mock");
  const { orderCode } = await searchParams;
  const payosOrderCode = Number(typeof orderCode === "string" ? orderCode : NaN);
  const payment = Number.isSafeInteger(payosOrderCode) ? getPaymentByPayosCode(payosOrderCode) : null;
  const order = payment ? getOrderById(payment.orderId) : null;
  const isPending = payment?.status === "pending";

  return (
    <section className="section">
      <div className="wrap narrow">
        <div className="panel stack-lg">
          <p className="eyebrow">PAYOS_MODE=mock</p>
          <h1>{t("title")}</h1>
          <p className="muted">{t("body")}</p>
          {payment && order ? (
            <>
              <dl className="summary-lines">
                <div>
                  <dt>{order.code}</dt>
                  <dd className="num">#{payment.payosOrderCode}</dd>
                </div>
                <div>
                  <dt>{t("amount")}</dt>
                  <dd className="num">{formatVnd(payment.amount, locale)}</dd>
                </div>
              </dl>
              <div className="btn-row">
                <form action={mockPayAction}>
                  <input type="hidden" name="orderCode" value={payment.payosOrderCode} />
                  <button type="submit" className="btn btn-primary" disabled={!isPending}>
                    {t("pay")}
                  </button>
                </form>
                <form action={mockCancelAction}>
                  <input type="hidden" name="orderCode" value={payment.payosOrderCode} />
                  <button type="submit" className="btn btn-ghost" disabled={!isPending}>
                    {t("cancel")}
                  </button>
                </form>
              </div>
            </>
          ) : (
            <p className="form-alert">{t("notFound")}</p>
          )}
        </div>
      </div>
    </section>
  );
}
