"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/session";
import {
  TAGS,
  readCourses,
  readFaqs,
  readPosts,
  readLinks,
  saveCourses,
  saveFaqs,
  savePosts,
  saveLinks,
} from "@/lib/content";
import { LINK_KINDS, type LinkKind, type SiteLink } from "../data/links";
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

// ---------- Links (header + phone menu) ----------

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function readLinkFields(fd: FormData): Omit<SiteLink, "id"> {
  const kind = String(fd.get("kind") ?? "") as LinkKind;
  if (!(kind in LINK_KINDS)) throw new InvalidInput("Pick a type of link.");
  const address = text(fd, "address", "Address", 300);
  let url: string;

  if (kind === "email") {
    const email = address.replace(/^mailto:/i, "");
    if (!EMAIL_RE.test(email)) throw new InvalidInput("Enter a valid email address, like you@example.com.");
    url = `mailto:${email}`;
  } else if (kind === "phone") {
    const phone = address.replace(/^tel:/i, "");
    const digits = phone.replace(/\D/g, "");
    if (!/^[+()\d\s.-]+$/.test(phone) || digits.length < 7 || digits.length > 15) {
      throw new InvalidInput("Enter a valid phone number, like (215) 555-0123.");
    }
    url = `tel:${phone.trim().startsWith("+") ? "+" : ""}${digits}`;
  } else {
    // Only real web addresses: https:// is added if left off; anything else
    // (javascript:, data:, etc.) is refused.
    let parsed: URL;
    try {
      parsed = new URL(/^[a-z][a-z\d+.-]*:/i.test(address) ? address : `https://${address}`);
    } catch {
      throw new InvalidInput("Enter a full web address, like https://www.facebook.com/your-page.");
    }
    if (!["https:", "http:"].includes(parsed.protocol) || !parsed.hostname.includes(".")) {
      throw new InvalidInput("Enter a full web address, like https://www.facebook.com/your-page.");
    }
    url = parsed.href;
  }

  const label = text(fd, "label", "Name", 40, { required: false }) || LINK_KINDS[kind].name;
  return { kind, label, url };
}

export async function addLink(_prev: FormState, fd: FormData): Promise<FormState> {
  return run(async () => {
    const links = await readLinks();
    if (links.length >= 12) throw new InvalidInput("You can have at most 12 links.");
    await saveLinks([...links, { id: crypto.randomUUID(), ...readLinkFields(fd) }]);
    updateTag(TAGS.links);
    return "Link added. It's on the live site now.";
  });
}

export async function saveLink(id: string, _prev: FormState, fd: FormData): Promise<FormState> {
  return run(async () => {
    const links = await readLinks();
    if (!links.some((l) => l.id === id)) throw new InvalidInput("That link no longer exists.");
    const fields = readLinkFields(fd);
    await saveLinks(links.map((l) => (l.id === id ? { ...l, ...fields } : l)));
    updateTag(TAGS.links);
  });
}

export async function deleteLink(id: string) {
  await requireAdmin();
  await saveLinks((await readLinks()).filter((l) => l.id !== id));
  updateTag(TAGS.links);
}

export async function moveLink(id: string, direction: "up" | "down") {
  await requireAdmin();
  const links = await readLinks();
  const i = links.findIndex((l) => l.id === id);
  const j = direction === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= links.length) return;
  [links[i], links[j]] = [links[j], links[i]];
  await saveLinks(links);
  updateTag(TAGS.links);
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
