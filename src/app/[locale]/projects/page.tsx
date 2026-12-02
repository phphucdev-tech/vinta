import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { pick } from "@/lib/localize";
import { pageMetadata } from "@/lib/seo";
import { listActiveProjects } from "@/server/content";
import type { Project } from "@/server/db/schema";
import { PageHead } from "@/components/content/PageHead";

export async function generateMetadata({ params }: PageProps<"/[locale]/projects">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "projects" });
  return pageMetadata({ locale, path: "/projects", title: t("title"), description: t("lede") });
}

interface ProjectItemProps {
  project: Project;
  index: number;
  locale: string;
  resultLabel: string;
}

function ProjectItem({ project, index, locale, resultLabel }: ProjectItemProps) {
  const tags = project.tags.split(",").map((tag) => tag.trim()).filter(Boolean);
  const result = pick(locale, project.resultVi, project.resultEn);
  return (
    <li className={project.imageUrl ? "project-item has-image" : "project-item"}>
      <span className="menu-no">{String(index + 1).padStart(2, "0")}</span>
      <div className="stack">
        <p className="eyebrow">{pick(locale, project.clientVi, project.clientEn)}</p>
        <h2 className="project-title">{pick(locale, project.titleVi, project.titleEn)}</h2>
        <p>{pick(locale, project.summaryVi, project.summaryEn)}</p>
        {result ? (
          <p className="muted">
            <strong>{resultLabel}:</strong> {result}
          </p>
        ) : null}
        {tags.length > 0 ? (
          <div className="row">
            {tags.map((tag) => (
              <span key={tag} className="chip">
                {tag}
              </span>
            ))}
          </div>
        ) : null}
      </div>
      {project.imageUrl ? (
        <div className="project-figure">
          {/* Admin-validated URL (uploads, bundled art or https); the box keeps the 16:10 layout. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={project.imageUrl} alt="" loading="lazy" decoding="async" width={1200} height={750} />
        </div>
      ) : null}
    </li>
  );
}

export default async function ProjectsPage({ params }: PageProps<"/[locale]/projects">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("projects");
  const nav = await getTranslations("nav");
  const projects = listActiveProjects();

  return (
    <>
      <PageHead title={t("title")} lede={t("lede")} />
      <section className="section">
        <div className="wrap">
          {projects.length === 0 ? (
            <div className="empty-state">
              <p>{t("empty")}</p>
              <Link href="/contact" className="btn btn-primary">
                {nav("contact")}
              </Link>
            </div>
          ) : (
            <ol className="project-list">
              {projects.map((project, index) => (
                <ProjectItem key={project.id} project={project} index={index} locale={locale} resultLabel={t("result")} />
              ))}
            </ol>
          )}
        </div>
      </section>
    </>
  );
}
