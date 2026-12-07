import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import Logo from "../components/Logo";
import { logout } from "../login/actions";
import AdminNav from "./AdminNav";

export const metadata: Metadata = {
  title: "Admin | Helping Hands Solutions",
  robots: { index: false, follow: false },
};

// Admin chrome: its own top bar instead of the public site header
// (data-admin-area hides that header; see globals.css).
// Each admin page still calls requireAdmin() itself.
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div data-admin-area className="min-h-full">
      <header className="border-b border-black/10 bg-white">
        <div className="mx-auto flex w-full max-w-[1800px] flex-wrap items-center gap-x-8 gap-y-4 px-4 py-4 sm:px-8 lg:px-12">
          <Link href="/admin" className="flex shrink-0 items-center gap-3" aria-label="Admin dashboard">
            <Logo className="h-12 w-auto" />
            <span className="font-serif text-2xl font-bold">Admin</span>
          </Link>

          <Suspense fallback={null}>
            <AdminNav />
          </Suspense>

          <div className="ml-auto flex items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-lg transition-colors hover:bg-accent-hover"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" strokeLinejoin="round" />
              </svg>
              Main website
            </Link>
            <form action={logout}>
              <button type="submit" className="rounded-lg border border-black/20 px-5 py-2.5 text-lg hover:bg-panel">
                Log out
              </button>
            </form>
          </div>
        </div>
      </header>

      <section className="mx-auto w-full max-w-[1800px] px-4 pb-24 pt-10 sm:px-8 lg:px-12">
        <Suspense fallback={<p className="text-xl">Checking your session…</p>}>{children}</Suspense>
      </section>
    </div>
  );
}
