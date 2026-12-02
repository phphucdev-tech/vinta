import "server-only";
import { and, asc, desc, eq, ne } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import {
  faqs,
  postCategories,
  posts,
  projects,
  teamMembers,
  type Faq,
  type Post,
  type PostCategory,
  type Project,
  type TeamMember,
} from "@/server/db/schema";

export function listPublishedPosts(categorySlug?: string, limit = 50): (Post & { category: PostCategory | null })[] {
  const db = getDb();
  const category = categorySlug
    ? db.select().from(postCategories).where(eq(postCategories.slug, categorySlug)).get()
    : undefined;
  if (categorySlug && !category) return [];
  const rows = db
    .select({ post: posts, category: postCategories })
    .from(posts)
    .leftJoin(postCategories, eq(posts.categoryId, postCategories.id))
    .where(category ? and(eq(posts.isPublished, true), eq(posts.categoryId, category.id)) : eq(posts.isPublished, true))
    .orderBy(desc(posts.publishedAt))
    .limit(limit)
    .all();
  return rows.map((row) => ({ ...row.post, category: row.category }));
}

export function getPublishedPost(slug: string): (Post & { category: PostCategory | null }) | null {
  const row = getDb()
    .select({ post: posts, category: postCategories })
    .from(posts)
    .leftJoin(postCategories, eq(posts.categoryId, postCategories.id))
    .where(and(eq(posts.slug, slug), eq(posts.isPublished, true)))
    .get();
  return row ? { ...row.post, category: row.category } : null;
}

export function listRelatedPosts(post: Post, limit = 2): Post[] {
  return getDb()
    .select()
    .from(posts)
    .where(and(eq(posts.isPublished, true), ne(posts.id, post.id)))
    .orderBy(desc(posts.publishedAt))
    .limit(limit)
    .all();
}

export function listPostCategories(): PostCategory[] {
  return getDb().select().from(postCategories).orderBy(asc(postCategories.sortOrder), asc(postCategories.id)).all();
}

export function getPostCategory(slug: string): PostCategory | null {
  return getDb().select().from(postCategories).where(eq(postCategories.slug, slug)).get() ?? null;
}

export function listActiveFaqs(limit?: number): Faq[] {
  const query = getDb().select().from(faqs).where(eq(faqs.isActive, true)).orderBy(asc(faqs.sortOrder), asc(faqs.id));
  return limit ? query.limit(limit).all() : query.all();
}

export function listActiveProjects(): Project[] {
  return getDb().select().from(projects).where(eq(projects.isActive, true)).orderBy(asc(projects.sortOrder), asc(projects.id)).all();
}

export function listActiveTeam(): TeamMember[] {
  return getDb()
    .select()
    .from(teamMembers)
    .where(eq(teamMembers.isActive, true))
    .orderBy(asc(teamMembers.sortOrder), asc(teamMembers.id))
    .all();
}
