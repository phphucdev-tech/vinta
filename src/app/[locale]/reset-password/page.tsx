import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/lib/seo";
import { PageHead } from "@/components/content/PageHead";
import { ResetPasswordForm } from "@/components/forms/AuthForms";

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{32,128}$/;

export async function generateMetadata({ params }: PageProps<"/[locale]/reset-password">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth" });
  // The token sits in the URL: never leak it through the Referer header.
  return { ...pageMetadata({ locale, path: "/reset-password", title: t("resetTitle"), noIndex: true }), referrer: "no-referrer" };
}

export default async function ResetPasswordPage({ params, searchParams }: PageProps<"/[locale]/reset-password">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { token } = await searchParams;
  const t = await getTranslations("auth");
  const validToken = typeof token === "string" && TOKEN_PATTERN.test(token) ? token : null;

  return (
    <>
      <PageHead title={t("resetTitle")} />
      <section className="section">
        <div className="wrap narrow">
          <div className="panel">
            {validToken ? (
              <ResetPasswordForm token={validToken} />
            ) : (
              <div className="stack">
                <p className="form-alert">{t("resetInvalid")}</p>
                <div>
                  <Link href="/forgot-password" className="btn btn-primary">
                    {t("forgotSubmit")}
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
