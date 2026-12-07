"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/session";
import {
  TAGS,
  readCourses,
  readFaqs,
  readPosts,
  saveCourses,
  saveFaqs,
  savePosts,
} from "@/lib/content";
import type { Course } from "../data/courses";

// Every action re-checks the session: never rely on proxy.ts alone.

export type FormState = { status: "idle" | "saved" | "error"; message?: string; at?: number };

class InvalidInput extends Error {}

function text(fd: FormData, name: string, label: string, max: number, { required = true } = {}) {
  const value = String(fd.get(name) ?? "").trim();
  if (required && !value) throw new InvalidInput(`${label} is required.`);
  if (value.length > max) throw new InvalidInput(`${label} must be ${max} characters or fewer.`);
  return value;
}

async function run(work: () => Promise<string | void>): Promise<FormState> {
  await requireAdmin();
  try {
    const message = await work();
    return { status: "saved", message: message || "Saved. The live site is updated.", at: Date.now() };
  } catch (err) {
    if (err instanceof InvalidInput) return { status: "error", message: err.message, at: Date.now() };
    console.error(err);
    return { status: "error", message: "Couldn't save. Please try again.", at: Date.now() };
  }
}

// ---------- Courses ----------

const ICONS: Course["icon"][] = ["heart", "cross", "aed", "pulse"];

export async function saveCourse(id: string, _prev: FormState, fd: FormData): Promise<FormState> {
  return run(async () => {
    const courses = await readCourses();
    const course = courses.find((c) => c.id === id);
    if (!course) throw new InvalidInput("That course no longer exists.");

    const priceRaw = text(fd, "price", "Price", 10, { required: false }).replace(/[$,\s]/g, "");
    let price: number | null = null;
    if (priceRaw) {
      price = Number(priceRaw);
      if (!Number.isFinite(price) || price < 0 || price > 100000) {
        throw new InvalidInput("Price must be a number, like 75. Leave it blank for \"Contact for pricing\".");
      }
      price = Math.round(price * 100) / 100;
    }

    const includes = text(fd, "includes", "What's included", 1500, { required: false })
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    if (includes.length > 10) throw new InvalidInput("List at most 10 \"What's included\" items.");
    if (includes.some((s) => s.length > 120)) throw new InvalidInput("Each \"What's included\" item must be 120 characters or fewer.");

    const icon = String(fd.get("icon")) as Course["icon"];
    const featured = fd.get("featured") === "on";

    const updated: Course = {
      ...course,
      name: text(fd, "name", "Name", 80),
      icon: ICONS.includes(icon) ? icon : course.icon,
      description: text(fd, "description", "Description", 600),
      price,
      priceNote: text(fd, "priceNote", "Price note", 40, { required: false }) || undefined,
      duration: text(fd, "duration", "Class length", 40, { required: false }) || null,
      includes,
      featured,
    };

    // Only one course can be "Most popular".
    await saveCourses(
      courses.map((c) => (c.id === id ? updated : featured ? { ...c, featured: false } : c)),
    );
    updateTag(TAGS.courses);
  });
}

// ---------- FAQ ----------

function readFaqFields(fd: FormData) {
  return {
    q: text(fd, "q", "Question", 200),
    a: text(fd, "a", "Answer", 2000),
  };
}

export async function addFaq(_prev: FormState, fd: FormData): Promise<FormState> {
  return run(async () => {
    const faqs = await readFaqs();
    if (faqs.length >= 50) throw new InvalidInput("The FAQ can have at most 50 questions.");
    await saveFaqs([...faqs, { id: crypto.randomUUID(), ...readFaqFields(fd) }]);
    updateTag(TAGS.faqs);
    return "Question added.";
  });
}

export async function saveFaq(id: string, _prev: FormState, fd: FormData): Promise<FormState> {
  return run(async () => {
    const faqs = await readFaqs();
    if (!faqs.some((f) => f.id === id)) throw new InvalidInput("That question no longer exists.");
    const fields = readFaqFields(fd);
    await saveFaqs(faqs.map((f) => (f.id === id ? { ...f, ...fields } : f)));
    updateTag(TAGS.faqs);
  });
}

export async function deleteFaq(id: string) {
  await requireAdmin();
  await saveFaqs((await readFaqs()).filter((f) => f.id !== id));
  updateTag(TAGS.faqs);
}

export async function moveFaq(id: string, direction: "up" | "down") {
  await requireAdmin();
  const faqs = await readFaqs();
  const i = faqs.findIndex((f) => f.id === id);
  const j = direction === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= faqs.length) return;
  [faqs[i], faqs[j]] = [faqs[j], faqs[i]];
  await saveFaqs(faqs);
  updateTag(TAGS.faqs);
}

// ---------- Blog ----------

function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

// originalSlug is null when creating a new post.
export async function savePost(originalSlug: string | null, _prev: FormState, fd: FormData): Promise<FormState> {
  let newSlug = "";
  const result = await run(async () => {
    const posts = await readPosts();
    const title = text(fd, "title", "Title", 150);
    const slug = slugify(text(fd, "slug", "Web address", 80, { required: false }) || title);
    if (!slug) throw new InvalidInput("Web address must contain letters or numbers.");
    if (posts.some((p) => p.slug === slug && p.slug !== originalSlug)) {
      throw new InvalidInput(`Another post already uses the address /blog/${slug}.`);
    }

    const date = text(fd, "date", "Date", 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) {
      throw new InvalidInput("Date must be a valid date.");
    }

    const body = text(fd, "body", "Post text", 20000)
      .replace(/\r\n/g, "\n")
      .split(/\n\s*\n/)
      .map((p) => p.replace(/\s*\n\s*/g, " ").trim())
      .filter(Boolean);

    const post = { slug, title, date, excerpt: text(fd, "excerpt", "Summary", 300), body };

    if (originalSlug === null) {
      await savePosts([post, ...posts]);
    } else {
      if (!posts.some((p) => p.slug === originalSlug)) throw new InvalidInput("That post no longer exists.");
      await savePosts(posts.map((p) => (p.slug === originalSlug ? post : p)));
    }
    updateTag(TAGS.posts);
    newSlug = slug;
  });

  // After creating a post, or changing its address, go to its edit page.
  if (result.status === "saved" && newSlug !== originalSlug) {
    redirect(`/admin/blog/${newSlug}`);
  }
  return result;
}

export async function deletePost(slug: string) {
  await requireAdmin();
  await savePosts((await readPosts()).filter((p) => p.slug !== slug));
  updateTag(TAGS.posts);
  redirect("/admin/blog");
}
