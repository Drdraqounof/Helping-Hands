import { Suspense } from "react";
import AdminLoading from "../AdminLoading";
import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { readPosts } from "@/lib/content";
import { formatDate } from "@/app/data/posts";

// Each admin page has its own <Suspense> below the shared /admin layout, so
// client navigations between admin pages show a fallback instead of blocking.
export default function AdminBlogPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AdminBlogPageContent />
    </Suspense>
  );
}

async function AdminBlogPageContent() {
  await requireAdmin();
  const posts = await readPosts();

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="font-serif text-5xl font-bold">Blog</h1>
          <p className="mt-4 text-lg text-black/70">
            Posts show on the <Link href="/blog" className="underline hover:text-brand-red">Blog page</Link>,
            newest first.
          </p>
        </div>
        <Link href="/admin/blog/new" className="rounded-lg bg-accent px-7 py-3 text-lg hover:bg-accent-hover">
          + New post
        </Link>
      </div>

      {posts.length === 0 ? (
        <p className="mt-10 text-xl">No posts yet.</p>
      ) : (
        <ul className="mt-10 divide-y divide-black/10 rounded-lg bg-white shadow-sm ring-1 ring-black/5">
          {posts.map((p) => (
            <li key={p.slug} className="flex flex-wrap items-center justify-between gap-4 p-6">
              <div className="min-w-0">
                <p className="text-black/60">{formatDate(p.date)}</p>
                <p className="mt-1 font-serif text-2xl font-bold">{p.title}</p>
              </div>
              <div className="flex items-center gap-6">
                <Link href={`/blog/${p.slug}`} className="text-lg underline hover:text-brand-red">
                  View
                </Link>
                <Link href={`/admin/blog/${p.slug}`} className="rounded-lg border border-black/20 px-5 py-2 text-lg hover:bg-panel">
                  Edit
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
