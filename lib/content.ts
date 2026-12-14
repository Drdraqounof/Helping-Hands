import "server-only";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { cacheLife, cacheTag } from "next/cache";
import { db, hasDatabase } from "./db";
import { courses as seedCourses, type Course } from "@/app/data/courses";
import { faqs as seedFaqs, type Faq } from "@/app/data/faqs";
import { posts as seedPosts, type Post } from "@/app/data/posts";
import { links as seedLinks, type SiteLink } from "@/app/data/links";

// Editable site content. Stored in Postgres when DATABASE_URL is set (required on
// Vercel), otherwise in JSON files in .data/ for local development. Until the
// owner saves something, the defaults in app/data/ are used.

export const DATA_DIR = path.join(process.cwd(), ".data");

export const TAGS = { courses: "courses", faqs: "faqs", posts: "posts", links: "links" } as const;

// `file` is e.g. "courses.json"; in the database the key is "courses".
const keyOf = (file: string) => file.replace(/\.json$/, "");

async function readJson<T>(file: string, fallback: T): Promise<T> {
  if (hasDatabase()) {
    const sql = await db();
    const rows = await sql`SELECT value FROM site_content WHERE key = ${keyOf(file)}`;
    return rows.length ? (rows[0].value as T) : fallback;
  }
  try {
    return JSON.parse(await readFile(path.join(DATA_DIR, file), "utf8")) as T;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return fallback;
    throw err;
  }
}

async function writeJson(file: string, value: unknown) {
  if (hasDatabase()) {
    const sql = await db();
    await sql`
      INSERT INTO site_content (key, value, updated_at)
      VALUES (${keyOf(file)}, ${JSON.stringify(value)}::jsonb, now())
      ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`;
    return;
  }
  await mkdir(DATA_DIR, { recursive: true });
  const target = path.join(DATA_DIR, file);
  const tmp = `${target}.${process.pid}.tmp`;
  await writeFile(tmp, JSON.stringify(value, null, 2), "utf8");
  await rename(tmp, target); // atomic replace, so a crash can't leave half a file
}

// ---- Reads (cached; admin saves call updateTag to refresh) ----

export async function getCourses(): Promise<Course[]> {
  "use cache";
  cacheTag(TAGS.courses);
  cacheLife("max");
  return readJson("courses.json", seedCourses);
}

export async function getFaqs(): Promise<Faq[]> {
  "use cache";
  cacheTag(TAGS.faqs);
  cacheLife("max");
  return readJson("faqs.json", seedFaqs);
}

export async function getLinks(): Promise<SiteLink[]> {
  "use cache";
  cacheTag(TAGS.links);
  cacheLife("max");
  return readJson("links.json", seedLinks);
}

export async function getPosts(): Promise<Post[]> {
  "use cache";
  cacheTag(TAGS.posts);
  cacheLife("max");
  const posts = await readJson("posts.json", seedPosts);
  return [...posts].sort((a, b) => b.date.localeCompare(a.date));
}

// Cached per slug (not via getPosts) so a post created after the build is found
// on its very first visit, instead of reusing the build-time post list.
export async function getPost(slug: string): Promise<Post | null> {
  "use cache";
  cacheTag(TAGS.posts);
  cacheLife("max");
  const posts = await readJson("posts.json", seedPosts);
  return posts.find((p) => p.slug === slug) ?? null;
}

// ---- Uncached reads for admin editors (always the latest) ----

export const readCourses = () => readJson("courses.json", seedCourses);
export const readFaqs = () => readJson("faqs.json", seedFaqs);
export const readLinks = () => readJson("links.json", seedLinks);
export const readPosts = async () =>
  [...(await readJson("posts.json", seedPosts))].sort((a, b) => b.date.localeCompare(a.date));

// ---- Writes (call only from admin Server Actions, after requireAdmin) ----

export const saveCourses = (courses: Course[]) => writeJson("courses.json", courses);
export const saveFaqs = (faqs: Faq[]) => writeJson("faqs.json", faqs);
export const saveLinks = (links: SiteLink[]) => writeJson("links.json", links);
export const savePosts = (posts: Post[]) => writeJson("posts.json", posts);
