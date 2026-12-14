"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import LinkIcon from "./LinkIcon";
import type { SiteLink } from "../data/links";

// Menu button + drop-down panel for phones and tablets (the full nav shows from lg up).
export default function MobileMenu({
  links,
  courses,
  social,
}: {
  links: { href: string; label: string }[];
  courses: { href: string; label: string }[];
  social: SiteLink[];
}) {
  const [open, setOpen] = useState(false);

  // Links close the menu on click. Also close on Escape and on Back/Forward.
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    window.addEventListener("popstate", close);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("popstate", close);
    };
  }, [open]);

  const linkClass = "block rounded-md px-4 py-3 text-lg hover:bg-panel";

  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((o) => !o)}
        className="flex h-11 w-11 items-center justify-center rounded-lg border border-black/15 hover:bg-panel"
      >
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>

      {open && (
        <nav
          id="mobile-menu"
          aria-label="Main"
          className="absolute inset-x-4 top-full z-30 mt-2 rounded-lg bg-white p-3 shadow-lg ring-1 ring-black/5 sm:inset-x-8"
        >
          <ul>
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} onClick={() => setOpen(false)} className={linkClass}>{l.label}</Link>
              </li>
            ))}
          </ul>
          <p className="mt-2 border-t border-black/10 px-4 pb-1 pt-3 text-sm font-semibold tracking-wide text-black/60">
            COURSES
          </p>
          <ul>
            {courses.map((c) => (
              <li key={c.href}>
                <Link href={c.href} onClick={() => setOpen(false)} className={linkClass}>{c.label}</Link>
              </li>
            ))}
          </ul>
          {social.length > 0 && (
            <>
              <p className="mt-2 border-t border-black/10 px-4 pb-1 pt-3 text-sm font-semibold tracking-wide text-black/60">
                FIND US
              </p>
              <ul>
                {social.map((l) => (
                  <li key={l.id}>
                    <a
                      href={l.url}
                      {...(l.url.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      onClick={() => setOpen(false)}
                      className={`${linkClass} flex items-center gap-3`}
                    >
                      <LinkIcon kind={l.kind} className="h-5 w-5 text-brand-red" />
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )}
          <div className="mt-2 border-t border-black/10 pt-2">
            <Link href="/login" onClick={() => setOpen(false)} className={linkClass}>Log in</Link>
          </div>
        </nav>
      )}
    </div>
  );
}
