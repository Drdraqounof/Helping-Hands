import { Suspense } from "react";
import AdminLoading from "./AdminLoading";
import VisitsChart from "./VisitsChart";
import SharePie from "./SharePie";
import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { readCourses, readFaqs, readLinks, readPosts } from "@/lib/content";
import { getVisitStats, type VisitStats } from "@/lib/visits";

// Each admin page has its own <Suspense> below the shared /admin layout, so
// client navigations between admin pages show a fallback instead of blocking.
export default function AdminDashboard() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AdminDashboardContent />
    </Suspense>
  );
}

async function AdminDashboardContent() {
  const email = await requireAdmin();
  const [stats, courses, faqs, posts, links] = await Promise.all([
    getVisitStats(),
    readCourses(),
    readFaqs(),
    readPosts(),
    readLinks(),
  ]);
  const unpriced = courses.filter((c) => c.price === null).length;

  const editors = [
    {
      title: "Courses & pricing",
      detail: `${courses.length} courses${unpriced ? `, ${unpriced} without a price` : ", all priced"}`,
      href: "/admin/courses",
      view: "/pricing",
    },
    { title: "FAQ", detail: `${faqs.length} questions`, href: "/admin/faq", view: "/faq" },
    { title: "Blog", detail: `${posts.length} ${posts.length === 1 ? "post" : "posts"}`, href: "/admin/blog", view: "/blog" },
    { title: "Links", detail: `${links.length} ${links.length === 1 ? "link" : "links"} (social pages, email, phone)`, href: "/admin/links", view: "/" },
  ];

  return (
    <>
      <p className="text-lg tracking-wide">ADMIN</p>
      <h1 className="mt-3 font-serif text-5xl font-bold sm:text-6xl">Dashboard</h1>
      <p className="mt-3 text-lg text-black/60">Signed in as {email}</p>

      <h2 className="mt-12 font-serif text-3xl font-bold">Site visits</h2>
      <dl className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Stat label="Page views today" value={stats.viewsToday} />
        <Stat label="Page views, 7 days" value={stats.views7} />
        <Stat label="Visitors, 7 days" value={stats.visitors7} />
        <Stat label="Page views, 30 days" value={stats.views30} />
        <Stat label="Visitors, 30 days" value={stats.visitors30} />
      </dl>

      <div className="mt-6 grid gap-6 xl:grid-cols-[3fr_2fr_2fr]">
        <Panel title="Page views, last 14 days">
          <DailyChart daily={stats.daily} />
        </Panel>
        <Panel title="Top pages (30 days)">
          {stats.topPages.length ? <SharePie rows={stats.topPages.map((r) => ({ ...r, label: pageName(r.label, posts) }))} unit="page view" /> : <p className="text-black/60">No visits yet.</p>}
        </Panel>
        <Panel title="Where visitors came from (30 days)">
          {stats.topReferrers.length ? (
            <SharePie rows={stats.topReferrers} unit="visit" />
          ) : (
            <p className="text-black/60">No referring sites yet. Visitors so far typed the address or used a bookmark.</p>
          )}
        </Panel>
      </div>
      <p className="mt-4 text-sm text-black/60">
        A visitor is one browser session. Your own visits while logged in, admin pages, and known bots aren&apos;t counted.
      </p>

      <h2 className="mt-16 font-serif text-3xl font-bold">Edit the website</h2>
      <ul className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        {editors.map((e) => (
          <li key={e.title} className="flex flex-col rounded-lg bg-white p-8 shadow-sm ring-1 ring-black/5">
            <h3 className="font-serif text-2xl font-bold">{e.title}</h3>
            <p className="mt-3 flex-1 text-lg">{e.detail}</p>
            <div className="mt-6 flex flex-wrap items-center gap-6">
              <Link href={e.href} className="rounded-lg bg-accent px-6 py-2.5 text-lg hover:bg-accent-hover">
                Edit
              </Link>
              <Link href={e.view} className="text-lg underline hover:text-brand-red">
                View on site
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg bg-white p-6 shadow-sm ring-1 ring-black/5">
      <dt className="text-base text-black/60">{label}</dt>
      <dd className="mt-2 font-serif text-4xl font-bold tabular-nums">{value.toLocaleString("en-US")}</dd>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg bg-white p-6 shadow-sm ring-1 ring-black/5">
      <h3 className="text-lg font-semibold">{title}</h3>
      <div className="mt-5">{children}</div>
    </section>
  );
}

const PAGE_NAMES: Record<string, string> = {
  "/": "Home",
  "/about": "About",
  "/contact": "Contact",
  "/pricing": "Pricing",
  "/faq": "FAQ",
  "/blog": "Blog",
  "/courses": "Courses",
};

// Turn a visited web address into a page name the owner recognizes.
function pageName(path: string, posts: { slug: string; title: string }[]) {
  if (PAGE_NAMES[path]) return PAGE_NAMES[path];
  const slug = path.match(/^\/blog\/([^/]+)$/)?.[1];
  const post = slug && posts.find((p) => p.slug === slug);
  return post ? `Blog: ${post.title}` : path;
}

function shortDay(day: string) {
  return new Date(`${day}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function DailyChart({ daily }: { daily: VisitStats["daily"] }) {
  const data = daily.map((d, i) => ({
    label: i === daily.length - 1 ? "Today" : shortDay(d.day),
    fullLabel: i === daily.length - 1 ? `Today (${shortDay(d.day)})` : shortDay(d.day),
    views: d.views,
    visitors: d.visitors,
  }));
  return (
    <figure>
      <VisitsChart data={data} />
      <figcaption className="sr-only">
        <ul>
          {daily.map((d) => (
            <li key={d.day}>
              {shortDay(d.day)}: {d.views} page views, {d.visitors} visitors
            </li>
          ))}
        </ul>
      </figcaption>
    </figure>
  );
}
