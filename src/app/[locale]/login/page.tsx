import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { localePath, pageMetadata } from "@/lib/seo";
import { getSessionUser } from "@/server/session";
import { PageHead } from "@/components/content/PageHead";
import { LoginForm } from "@/components/forms/AuthForms";

export async function generateMetadata({ params }: PageProps<"/[locale]/login">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth" });
  return pageMetadata({ locale, path: "/login", title: t("loginTitle"), noIndex: true });
}

export default async function LoginPage({ params, searchParams }: PageProps<"/[locale]/login">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { next } = await searchParams;
  const accountPath = localePath(locale, "/account");
  const nextPath = typeof next === "string" ? next : accountPath;
  if (await getSessionUser()) redirect(accountPath);

  const t = await getTranslations("auth");
  return (
    <>
      <PageHead title={t("loginTitle")} lede={t("loginLede")} />
      <section className="section">
        <div className="wrap narrow">
          <div className="panel">
            <LoginForm nextPath={nextPath} />
          </div>
        </div>
      </section>
    </>
  );
}
