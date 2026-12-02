import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { logoutAction } from "@/app/actions/auth";
import { Link } from "@/i18n/navigation";
import { formatDate } from "@/lib/localize";
import { formatVnd } from "@/lib/money";
import { localePath, pageMetadata } from "@/lib/seo";
import { listOrdersForUser } from "@/server/orders";
import { requireUser } from "@/server/session";
import { PageHead } from "@/components/content/PageHead";
import type { Order } from "@/server/db/schema";

export async function generateMetadata({ params }: PageProps<"/[locale]/account">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return pageMetadata({ locale, path: "/account", title: t("orders"), noIndex: true });
}

function orderPrice(order: Order): number | null {
  return order.quotedPrice ?? order.estimatedPrice;
}

export default async function AccountPage({ params }: PageProps<"/[locale]/account">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const accountPath = localePath(locale, "/account");
  const user = await requireUser(`${localePath(locale, "/login")}?next=${encodeURIComponent(accountPath)}`);
  const t = await getTranslations("account");
  const ts = await getTranslations("status");
  const tl = await getTranslations("lookup");
  const userOrders = listOrdersForUser(user.id, user.email);

  return (
    <>
      <PageHead title={t("title", { name: user.name })} lede={t("lede", { email: user.email })}>
        <form action={logoutAction}>
          <button type="submit" className="btn btn-ghost">
            {t("logout")}
          </button>
        </form>
      </PageHead>
      <section className="section">
        <div className="wrap stack-lg">
          <h2 className="group-title">{t("orders")}</h2>
          {userOrders.length === 0 ? (
            <div className="panel stack">
              <p>{t("empty")}</p>
              <div>
                <Link href="/services" className="btn btn-primary">
                  {t("browse")}
                </Link>
              </div>
            </div>
          ) : (
            <ul className="order-list">
              {userOrders.map((order) => {
                const price = orderPrice(order);
                return (
                  <li key={order.id}>
                    <Link href={`/order-lookup?code=${order.code}`} className="order-row">
                      <span className="mono">{order.code}</span>
                      <span>{order.serviceName}</span>
                      <span className="muted">{formatDate(order.createdAt, locale)}</span>
                      <span className="num">{price === null ? tl("quotePending") : formatVnd(price, locale)}</span>
                      <span className={`status status-${order.status}`}>{ts(order.status)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
