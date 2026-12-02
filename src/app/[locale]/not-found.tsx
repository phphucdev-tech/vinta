import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function NotFound() {
  const t = await getTranslations("notFound");
  return (
    <section className="section">
      <div className="wrap stack-lg">
        <p className="order-code" aria-hidden="true">404</p>
        <h1>{t("title")}</h1>
        <p className="lede">{t("body")}</p>
        <div className="row">
          <Link href="/" className="btn btn-primary">{t("home")}</Link>
          <Link href="/services" className="btn">{t("services")}</Link>
        </div>
      </div>
    </section>
  );
}
