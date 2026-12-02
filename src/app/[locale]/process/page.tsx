import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/lib/seo";
import { PageHead } from "@/components/content/PageHead";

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
      <PageHead title={t("title")} lede={t("lede")} />
      <section className="section">
        <div className="wrap">
          <ol className="steps steps-ink steps-single">
            {steps.map((step) => (
              <li key={step.title} className="step">
                <div>
                  <h2 className="step-title">{step.title}</h2>
                  <p className="muted">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="section block-ink">
        <div className="wrap">
          <div className="cta-band">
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
