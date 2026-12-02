import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getOrderByCode } from "@/server/orders";
import { latestPaymentForOrder, reconcilePendingPayments } from "@/server/payments/service";
import { logger } from "@/server/logger";
import { AutoRefresh } from "@/components/order/AutoRefresh";
import { PaymentShell } from "@/components/order/PaymentShell";
import type { Order, Payment } from "@/server/db/schema";

export const metadata: Metadata = { robots: { index: false, follow: false } };

const REFRESH_INTERVAL_MS = 4000;
const REFRESH_MAX_ATTEMPTS = 30;

function maskEmail(email: string): string {
  const [local = "", domain = ""] = email.split("@");
  return `${local.slice(0, 2)}${"•".repeat(Math.max(local.length - 2, 1))}@${domain}`;
}

/** Status comes from our database only; the query string just names the order. */
async function currentPayment(order: Order): Promise<Payment | null> {
  const latest = latestPaymentForOrder(order.id);
  if (latest?.status !== "pending") return latest;
  try {
    await reconcilePendingPayments(new Date(), order.id);
  } catch (error) {
    logger.error("payment.return_reconcile_failed", { orderCode: order.code, error: error instanceof Error ? error.message : String(error) });
  }
  return latestPaymentForOrder(order.id);
}

export default async function PaymentSuccessPage({ params, searchParams }: PageProps<"/[locale]/payment/success">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("payment");
  const { order: rawCode } = await searchParams;
  const code = typeof rawCode === "string" ? rawCode.trim().toUpperCase() : "";
  const order = code ? getOrderByCode(code) : null;

  if (!order) {
    return (
      <PaymentShell eyebrow={t("orderCode")} title={t("notFoundTitle")} body={t("notFoundBody")}>
        <Link href="/order-lookup" className="btn btn-primary">
          {t("trackOrder")}
        </Link>
      </PaymentShell>
    );
  }

  const payment = await currentPayment(order);
  const isPaid = payment?.status === "paid";
  const isPending = payment?.status === "pending";
  let title = t("cancelTitle");
  let body = t("cancelBody", { code: order.code });
  if (isPaid) {
    title = t("successTitle");
    body = t("successBody", { email: maskEmail(order.customerEmail) });
  } else if (isPending) {
    title = t("pendingTitle");
    body = t("pendingBody");
  }

  return (
    <PaymentShell eyebrow={t("orderCode")} title={title} body={body} code={order.code} isDone={isPaid}>
      {isPending ? <AutoRefresh intervalMs={REFRESH_INTERVAL_MS} maxAttempts={REFRESH_MAX_ATTEMPTS} /> : null}
      <Link href={`/order-lookup?code=${order.code}`} className="btn btn-primary">
        {t("trackOrder")}
      </Link>
      <Link href="/" className="btn btn-ghost">
        {t("backHome")}
      </Link>
    </PaymentShell>
  );
}
