import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMetadata } from "@/lib/seo";
import { PageHead } from "@/components/content/PageHead";
import { ForgotPasswordForm } from "@/components/forms/AuthForms";

export async function generateMetadata({ params }: PageProps<"/[locale]/forgot-password">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth" });
  return pageMetadata({ locale, path: "/forgot-password", title: t("forgotTitle"), noIndex: true });
}

export default async function ForgotPasswordPage({ params }: PageProps<"/[locale]/forgot-password">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("auth");
  return (
    <>
      <PageHead title={t("forgotTitle")} lede={t("forgotLede")} />
      <section className="section">
        <div className="wrap narrow">
          <div className="panel">
            <ForgotPasswordForm />
          </div>
        </div>
      </section>
    </>
  );
}
