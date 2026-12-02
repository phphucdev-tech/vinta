import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/lib/seo";
import { getOrderByCode } from "@/server/orders";
import { canAccessOrder } from "@/server/order-access";
import { getSessionUser } from "@/server/session";
import { PageHead } from "@/components/content/PageHead";
import { LookupForm } from "@/components/order/OrderActions";
import { OrderDetail } from "@/components/order/OrderDetail";

const MAX_CODE_LENGTH = 20;

export async function generateMetadata({ params }: PageProps<"/[locale]/order-lookup">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "lookup" });
  return pageMetadata({ locale, path: "/order-lookup", title: t("title"), noIndex: true });
}

export default async function OrderLookupPage({ params, searchParams }: PageProps<"/[locale]/order-lookup">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("lookup");
  const { code: rawCode } = await searchParams;
  const code = typeof rawCode === "string" ? rawCode.trim().toUpperCase().slice(0, MAX_CODE_LENGTH) : "";
  const user = await getSessionUser();
  const order = code ? getOrderByCode(code) : null;
  const isAllowed = order ? await canAccessOrder(order, user) : false;

  if (order && isAllowed) {
    return (
      <>
        <PageHead title={t("title")} />
        <section className="section">
          <div className="wrap stack-lg">
            <OrderDetail order={order} locale={locale} />
            <Link href="/order-lookup" className="text-link">
              {t("backToLookup")}
            </Link>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <PageHead title={t("title")} lede={t("lede")} />
      <section className="section">
        <div className="wrap narrow stack-lg">
          <div className="panel">
            <LookupForm defaultCode={code} />
          </div>
          {user ? null : (
            <p className="muted">
              {t.rich("loginHint", {
                link: (chunks) => (
                  <Link href="/login" className="text-link">
                    {chunks}
                  </Link>
                ),
              })}
            </p>
          )}
        </div>
      </section>
    </>
  );
}
