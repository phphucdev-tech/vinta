import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pick } from "@/lib/localize";
import { resolveDepositPercent } from "@/lib/pricing";
import { pageMetadata } from "@/lib/seo";
import { getActiveServiceBySlug, type ServiceWithOptions } from "@/server/catalog";
import { getSessionUser } from "@/server/session";
import { getSetting } from "@/server/settings";
import { PageHead } from "@/components/content/PageHead";
import { OrderForm, type OrderFormService } from "@/components/order/OrderForm";

export async function generateMetadata({ params }: PageProps<"/[locale]/order/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  const service = getActiveServiceBySlug(slug);
  if (!service) return {};
  const t = await getTranslations({ locale, namespace: "order" });
  return pageMetadata({ locale, path: `/order/${slug}`, title: t("title", { service: pick(locale, service.nameVi, service.nameEn) }),
    description: pick(locale, service.summaryVi, service.summaryEn),
    noIndex: true,
  });
}

/** Only plain, serialisable fields cross into the client form. */
function toFormService(service: ServiceWithOptions, locale: string, depositPercent: number): OrderFormService {
  return {
    slug: service.slug,
    name: pick(locale, service.nameVi, service.nameEn),
    unit: pick(locale, service.unitVi, service.unitEn),
    basePrice: service.basePrice,
    depositPercent,
    requiresFullPayment: service.requiresFullPayment,
    options: service.options.map((option) => ({
      key: option.key,
      kind: option.kind,
      label: pick(locale, option.labelVi, option.labelEn),
      help: pick(locale, option.helpVi, option.helpEn),
      unitPrice: option.unitPrice,
      included: option.included,
      minQty: option.minQty,
      maxQty: option.maxQty,
      choices: option.choices.map((choice) => ({
        key: choice.key,
        label: pick(locale, choice.labelVi, choice.labelEn),
        priceDelta: choice.priceDelta,
      })),
    })),
  };
}

export default async function OrderPage({ params }: PageProps<"/[locale]/order/[slug]">) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const service = getActiveServiceBySlug(slug);
  if (!service) notFound();

  const t = await getTranslations("order");
  const depositPercent = resolveDepositPercent(service, getSetting("payment").defaultDepositPercent);
  const user = await getSessionUser();
  const formService = toFormService(service, locale, depositPercent);

  return (
    <>
      <PageHead title={t("title", { service: formService.name })} lede={t("lede")} />
      <section className="section">
        <div className="wrap">
          <OrderForm service={formService} prefill={{ name: user?.name ?? "", email: user?.email ?? "", phone: user?.phone ?? "" }} />
        </div>
      </section>
    </>
  );
}
