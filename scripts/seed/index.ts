/**
 * Idempotent seed: each content table is filled only while it is empty, so re-running never
 * overwrites what the owner edited in admin. Usage: npm run db:seed
 */
import { sql } from "drizzle-orm";
import { getDb, getSqlite } from "@/server/db/client";
import {
  faqs,
  optionChoices,
  postCategories,
  posts,
  projects,
  serviceOptions,
  services,
  settings,
  teamMembers,
} from "@/server/db/schema";
import { SETTING_DEFAULTS } from "@/server/settings";
import { ensureAdminFromEnv } from "@/server/users";
import { logger } from "@/server/logger";
import { SEED_SERVICES, type SeedService } from "./services";
import { SEED_FAQS } from "./faqs";
import { SEED_CATEGORIES, SEED_POSTS } from "./posts";
import { SEED_POLICIES, SEED_PROJECTS, SEED_TEAM } from "./pages";

const DAY_MS = 86_400_000;
type Db = ReturnType<typeof getDb>;

function isEmpty(db: Db, table: typeof services | typeof faqs | typeof posts | typeof projects | typeof teamMembers | typeof postCategories): boolean {
  const row = db.select({ count: sql<number>`count(*)` }).from(table).get();
  return (row?.count ?? 0) === 0;
}

function insertService(db: Db, service: SeedService, sortOrder: number): void {
  const { options, ...fields } = service;
  const created = db
    .insert(services)
    .values({ ...fields, requiresFullPayment: fields.requiresFullPayment ?? false, sortOrder })
    .returning({ id: services.id })
    .get();
  options.forEach((option, optionIndex) => {
    const { choices = [], ...optionFields } = option;
    const createdOption = db
      .insert(serviceOptions)
      .values({ ...optionFields, serviceId: created.id, sortOrder: optionIndex })
      .returning({ id: serviceOptions.id })
      .get();
    choices.forEach((choice, choiceIndex) => {
      db.insert(optionChoices).values({ ...choice, optionId: createdOption.id, sortOrder: choiceIndex }).run();
    });
  });
}

function seedCatalog(db: Db): number {
  if (!isEmpty(db, services)) return 0;
  SEED_SERVICES.forEach((service, index) => insertService(db, service, index));
  return SEED_SERVICES.length;
}

function seedBlog(db: Db, now: number): number {
  if (isEmpty(db, postCategories)) {
    SEED_CATEGORIES.forEach((category, index) => db.insert(postCategories).values({ ...category, sortOrder: index }).run());
  }
  if (!isEmpty(db, posts)) return 0;
  const categoryIds = new Map(db.select().from(postCategories).all().map((c) => [c.slug, c.id]));
  for (const post of SEED_POSTS) {
    const { categorySlug, ageDays, ...fields } = post;
    db.insert(posts)
      .values({ ...fields, categoryId: categoryIds.get(categorySlug) ?? null, isPublished: true, publishedAt: new Date(now - ageDays * DAY_MS) })
      .run();
  }
  return SEED_POSTS.length;
}

function seedPages(db: Db): { faqs: number; projects: number; team: number } {
  const counts = { faqs: 0, projects: 0, team: 0 };
  if (isEmpty(db, faqs)) {
    SEED_FAQS.forEach((faq, index) => db.insert(faqs).values({ ...faq, sortOrder: index }).run());
    counts.faqs = SEED_FAQS.length;
  }
  if (isEmpty(db, projects)) {
    SEED_PROJECTS.forEach((project, index) => db.insert(projects).values({ ...project, sortOrder: index }).run());
    counts.projects = SEED_PROJECTS.length;
  }
  if (isEmpty(db, teamMembers)) {
    SEED_TEAM.forEach((member, index) => db.insert(teamMembers).values({ ...member, sortOrder: index }).run());
    counts.team = SEED_TEAM.length;
  }
  return counts;
}

function seedSettings(db: Db): void {
  const values = { ...SETTING_DEFAULTS, policies: SEED_POLICIES };
  for (const [key, value] of Object.entries(values)) {
    db.insert(settings).values({ key, value: JSON.stringify(value) }).onConflictDoNothing().run();
  }
}

async function main(): Promise<void> {
  const db = getDb();
  const now = Date.now();
  const summary = getSqlite().transaction(() => {
    const servicesAdded = seedCatalog(db);
    const postsAdded = seedBlog(db, now);
    const pageCounts = seedPages(db);
    seedSettings(db);
    return { servicesAdded, postsAdded, ...pageCounts };
  })();
  await ensureAdminFromEnv();
  logger.info("seed.done", summary);
}

main().catch((error: unknown) => {
  logger.error("seed.failed", { error: error instanceof Error ? error.message : String(error) });
  process.exitCode = 1;
});
