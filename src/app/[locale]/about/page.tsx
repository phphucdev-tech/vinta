import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pick, pickLocalized } from "@/lib/localize";
import { pageMetadata } from "@/lib/seo";
import { listActiveTeam } from "@/server/content";
import { getSetting } from "@/server/settings";
import { PageHead } from "@/components/content/PageHead";
import { Markdown } from "@/components/content/Markdown";

interface Value {
  title: string;
  body: string;
}

export async function generateMetadata({ params }: PageProps<"/[locale]/about">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });
  const about = getSetting("about");
  return pageMetadata({ locale, path: "/about", title: t("title"), description: pickLocalized(locale, about.mission) });
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default async function AboutPage({ params }: PageProps<"/[locale]/about">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("about");
  const about = getSetting("about");
  const team = listActiveTeam();
  const values = t.raw("values") as Value[];

  return (
    <>
      <PageHead title={t("title")} lede={pickLocalized(locale, about.mission)} />
      <section className="section">
        <div className="wrap split">
          <h2>{t("storyTitle")}</h2>
          <Markdown source={pickLocalized(locale, about.story)} />
        </div>
      </section>
      <section className="section block-ink">
        <div className="wrap split">
          <h2>{t("valuesTitle")}</h2>
          <ol className="steps steps-single">
            {values.map((value) => (
              <li key={value.title} className="step">
                <div>
                  <h3>{value.title}</h3>
                  <p className="muted">{value.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="section" aria-labelledby="team-title">
        <div className="wrap">
          <div className="section-head">
            <h2 id="team-title">{t("teamTitle")}</h2>
          </div>
          {team.length === 0 ? (
            <p className="empty-state">{t("teamEmpty")}</p>
          ) : (
            <ul className="team-list">
              {team.map((member) => (
                <li key={member.id} className="team-member">
                  <span className="team-avatar" aria-hidden="true">
                    {initials(member.name)}
                  </span>
                  <div className="stack">
                    <div>
                      <h3>{member.name}</h3>
                      <p className="eyebrow">{pick(locale, member.roleVi, member.roleEn)}</p>
                    </div>
                    <p className="muted">{pick(locale, member.bioVi, member.bioEn)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
