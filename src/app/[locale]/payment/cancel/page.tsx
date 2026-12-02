import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getOrderByCode } from "@/server/orders";
import { PaymentShell } from "@/components/order/PaymentShell";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** PayOS cancel return. The pending link is closed by reconcile, not by trusting this request. */
export default async function PaymentCancelPage({ params, searchParams }: PageProps<"/[locale]/payment/cancel">) {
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

  return (
    <PaymentShell eyebrow={t("orderCode")} title={t("cancelTitle")} body={t("cancelBody", { code: order.code })} code={order.code}>
      <Link href={`/order-lookup?code=${order.code}`} className="btn btn-primary">
        {t("trackOrder")}
      </Link>
      <Link href="/" className="btn btn-ghost">
        {t("backHome")}
      </Link>
    </PaymentShell>
  );
}
