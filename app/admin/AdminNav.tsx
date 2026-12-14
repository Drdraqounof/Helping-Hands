"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/courses", label: "Courses & pricing" },
  { href: "/admin/faq", label: "FAQ" },
  { href: "/admin/blog", label: "Blog" },
  { href: "/admin/links", label: "Links" },
];

export default function AdminNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="flex flex-wrap gap-2">
      {links.map((l) => {
        const active = l.href === "/admin" ? pathname === "/admin" : pathname.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-lg px-5 py-2.5 text-lg transition-colors ${
              active ? "bg-foreground text-white" : "hover:bg-panel"
            }`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
