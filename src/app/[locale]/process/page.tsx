import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/lib/seo";
import { PageHead } from "@/components/content/PageHead";
import { Mascot } from "@/components/brand/Mascot";
import { Illustration } from "@/components/brand/Illustration";

interface Step {
  title: string;
  body: string;
}

export async function generateMetadata({ params }: PageProps<"/[locale]/process">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "process" });
  return pageMetadata({ locale, path: "/process", title: t("title"), description: t("lede") });
}

export default async function ProcessPage({ params }: PageProps<"/[locale]/process">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("process");
  const nav = await getTranslations("nav");
  const steps = t.raw("steps") as Step[];

  return (
    <>
      <PageHead title={t("title")} lede={t("lede")} art={<Mascot pose="laptop" className="head-mascot" />} />
      <section className="section block-cream road-scene" aria-labelledby="road-title">
        <Illustration name="bg-road" className="scene-bg road-bg" sizes="100vw" />
        <div className="wrap">
          <h2 id="road-title" className="visually-hidden">
            {t("pathTitle")}
          </h2>
          <ol className="road">
            {steps.map((step, index) => (
              <li key={step.title} className="road-step" data-reveal>
                <span className="road-badge" aria-hidden="true">
                  {index + 1}
                </span>
                <div className="road-card">
                  <p className="road-label">{t("stepLabel", { n: index + 1 })}</p>
                  <h3>{step.title}</h3>
                  <p className="muted">{step.body}</p>
                </div>
              </li>
            ))}
            <li className="road-step road-done" data-reveal>
              <Mascot pose="celebrate" className="road-mascot" />
              <div className="road-card road-card-done">
                <h3>{t("doneTitle")}</h3>
                <p>{t("doneBody")}</p>
              </div>
            </li>
          </ol>
        </div>
      </section>
      <section className="section block-ink">
        <div className="wrap">
          <div className="cta-band">
            <Mascot pose="point" className="cta-mascot" />
            <h2>{t("warrantyTitle")}</h2>
            <p className="lede">{t("warrantyBody")}</p>
            <div>
              <Link href="/services" className="btn btn-primary">
                {nav("order")}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
