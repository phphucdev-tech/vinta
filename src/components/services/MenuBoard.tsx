import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { pick } from "@/lib/localize";
import { formatVnd } from "@/lib/money";
import { startingPrice, type ServiceWithOptions } from "@/server/catalog";

interface MenuBoardProps {
  services: ServiceWithOptions[];
  locale: string;
  /** Numbering continues across groups on the services page. */
  startAt?: number;
}

export async function MenuBoard({ services, locale, startAt = 1 }: MenuBoardProps) {
  const t = await getTranslations("services");
  return (
    <ol className="menu-board">
      {services.map((service, index) => {
        const price = startingPrice(service);
        const unit = pick(locale, service.unitVi, service.unitEn);
        return (
          <li key={service.id} className="menu-item">
            <Link href={`/services/${service.slug}`}>
              <span className="menu-no">{String(startAt + index).padStart(2, "0")}</span>
              <span className="menu-body">
                <span className="menu-name">{pick(locale, service.nameVi, service.nameEn)}</span>
                <span className="muted">{pick(locale, service.summaryVi, service.summaryEn)}</span>
              </span>
              <span className="menu-price">
                {price === null ? (
                  t("quoteAfterSurvey")
                ) : (
                  <>
                    <small>{t("from")} </small>
                    {formatVnd(price, locale)}
                    <small> {t("per", { unit })}</small>
                  </>
                )}
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
