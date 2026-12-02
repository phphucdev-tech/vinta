import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { localePath, pageMetadata } from "@/lib/seo";
import { getSessionUser } from "@/server/session";
import { PageHead } from "@/components/content/PageHead";
import { RegisterForm } from "@/components/forms/AuthForms";

export async function generateMetadata({ params }: PageProps<"/[locale]/register">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth" });
  return pageMetadata({ locale, path: "/register", title: t("registerTitle"), noIndex: true });
}

export default async function RegisterPage({ params }: PageProps<"/[locale]/register">) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (await getSessionUser()) redirect(localePath(locale, "/account"));

  const t = await getTranslations("auth");
  return (
    <>
      <PageHead title={t("registerTitle")} lede={t("registerLede")} />
      <section className="section">
        <div className="wrap narrow">
          <div className="panel">
            <RegisterForm />
          </div>
        </div>
      </section>
    </>
  );
}
