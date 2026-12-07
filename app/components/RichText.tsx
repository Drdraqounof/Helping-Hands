import Link from "next/link";

// Renders plain text with [link text](url) links. Everything else is shown as
// text (React escapes it), so admin-entered content can't inject HTML.
// Only site paths ("/pricing") and http(s) URLs become links.

const LINK = /\[([^\]\n]+)\]\(([^)\s]+)\)/g;

export default function RichText({ text }: { text: string }) {
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(LINK)) {
    const [whole, label, href] = m;
    const i = m.index;
    const internal = href.startsWith("/") && !href.startsWith("//");
    const external = /^https?:\/\//i.test(href);
    if (!internal && !external) continue;
    parts.push(text.slice(last, i));
    parts.push(
      internal ? (
        <Link key={i} href={href} className="underline hover:text-brand-red">
          {label}
        </Link>
      ) : (
        <a key={i} href={href} target="_blank" rel="noopener noreferrer" className="underline hover:text-brand-red">
          {label}
        </a>
      ),
    );
    last = i + whole.length;
  }
  parts.push(text.slice(last));
  return <>{parts}</>;
}
