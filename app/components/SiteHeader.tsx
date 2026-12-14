import Link from "next/link";
import Logo from "./Logo";
import CoursesMenu, { courseLinks } from "./CoursesMenu";
import MobileMenu from "./MobileMenu";
import LinkIcon from "./LinkIcon";
import { getLinks } from "@/lib/content";
import { HEADER_LINK_LIMIT } from "../data/links";

const navLinks = [
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/pricing", label: "Pricing" },
  { href: "/faq", label: "FAQ" },
  { href: "/blog", label: "Blog" },
];

// Sizes step up with the screen: menu button below lg, full nav from lg,
// roomier spacing and bigger text from xl. Labels never wrap.
export default async function SiteHeader() {
  const links = await getLinks();
  const headerLinks = links.slice(0, HEADER_LINK_LIMIT);
  return (
    <header className="site-header relative mx-auto flex w-full max-w-[1800px] items-center gap-4 px-4 py-4 sm:px-8 sm:py-6 lg:gap-6 lg:px-12">
      <Link href="/" className="shrink-0" aria-label="Helping Hands Solutions home">
        <Logo className="h-16 w-auto sm:h-20 xl:h-24" />
      </Link>

      <span aria-hidden className="hidden h-8 w-px bg-foreground lg:block" />

      <nav aria-label="Main" className="hidden flex-1 items-center gap-6 whitespace-nowrap text-lg lg:flex xl:gap-8 xl:text-xl">
        {navLinks.map((link) => (
          <Link key={link.href} href={link.href} className="hover:text-brand-red">
            {link.label}
          </Link>
        ))}
        <CoursesMenu />
      </nav>

      <div className="ml-auto flex shrink-0 items-center gap-3 whitespace-nowrap sm:gap-5 xl:gap-6">
        {headerLinks.map((l, i) => (
          <a
            key={l.id}
            href={l.url}
            {...(l.url.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            aria-label={l.label}
            title={l.label}
            className={`hover:text-brand-red ${i > 0 ? "hidden sm:inline" : ""}`}
          >
            <LinkIcon kind={l.kind} />
          </a>
        ))}
        <Link href="/login" className="hidden text-lg hover:text-brand-red lg:inline">
          Log in
        </Link>
        <Link
          href="/contact"
          className="rounded-lg bg-accent px-4 py-2.5 text-base transition-colors hover:bg-accent-hover sm:px-6 sm:py-3 sm:text-lg xl:px-9 xl:py-4 xl:text-xl"
        >
          Save a Life
        </Link>
        <MobileMenu links={navLinks} courses={courseLinks} social={links} />
      </div>
    </header>
  );
}
