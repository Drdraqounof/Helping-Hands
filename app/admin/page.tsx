import { Suspense } from "react";
import AdminLoading from "./AdminLoading";
import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { readCourses, readFaqs, readPosts } from "@/lib/content";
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
  const [stats, courses, faqs, posts] = await Promise.all([
    getVisitStats(),
    readCourses(),
    readFaqs(),
    readPosts(),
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
          <RankList rows={stats.topPages} empty="No visits yet." link />
        </Panel>
        <Panel title="Where visitors came from (30 days)">
          <RankList rows={stats.topReferrers} empty="No referring sites yet. Visitors so far typed the address or used a bookmark." />
        </Panel>
      </div>
      <p className="mt-4 text-sm text-black/60">
        A visitor is one browser session. Your own visits while logged in, admin pages, and known bots aren&apos;t counted.
      </p>

      <h2 className="mt-16 font-serif text-3xl font-bold">Edit the website</h2>
      <ul className="mt-6 grid gap-6 md:grid-cols-3">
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

function shortDay(day: string) {
  return new Date(`${day}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function DailyChart({ daily }: { daily: VisitStats["daily"] }) {
  const max = Math.max(1, ...daily.map((d) => d.views));
  return (
    <figure>
      <div className="flex h-48 items-end gap-1.5" aria-hidden>
        {daily.map((d) => (
          <div key={d.day} className="group relative flex h-full flex-1 flex-col justify-end" title={`${shortDay(d.day)}: ${d.views}`}>
            <span className="mb-1 text-center text-xs tabular-nums text-black/60">{d.views || ""}</span>
            <div
              className="rounded-t bg-brand-red/80 group-hover:bg-brand-red"
              style={{ height: `${(d.views / max) * 85}%`, minHeight: d.views ? 4 : 1 }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-sm text-black/60" aria-hidden>
        <span>{shortDay(daily[0].day)}</span>
        <span>Today</span>
      </div>
      <figcaption className="sr-only">
        <ul>
          {daily.map((d) => (
            <li key={d.day}>
              {shortDay(d.day)}: {d.views} page views
            </li>
          ))}
        </ul>
      </figcaption>
    </figure>
  );
}

function RankList({ rows, empty, link = false }: { rows: { label: string; count: number }[]; empty: string; link?: boolean }) {
  if (rows.length === 0) return <p className="text-black/60">{empty}</p>;
  const max = rows[0].count;
  return (
    <ol className="space-y-3">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="flex justify-between gap-4 text-base">
            {link ? (
              <Link href={r.label} className="truncate underline hover:text-brand-red">
                {r.label}
              </Link>
            ) : (
              <span className="truncate">{r.label}</span>
            )}
            <span className="tabular-nums text-black/70">{r.count}</span>
          </div>
          <div className="mt-1 h-1.5 rounded bg-panel">
            <div className="h-full rounded bg-brand-red/70" style={{ width: `${(r.count / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ol>
  );
}
