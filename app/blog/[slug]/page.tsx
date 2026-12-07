import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import RichText from "../../components/RichText";
import { formatDate } from "../../data/posts";
import { getPost } from "@/lib/content";

// Cache Components needs at least one param here, but prebuilding real posts
// makes later admin edits show stale content on the first visit after a save.
// So prebuild only a placeholder that can never be a real slug (slugs never
// contain "_"); every real post renders on its first visit and is then cached
// until it's edited in /admin/blog.
export function generateStaticParams() {
  return [{ slug: "_shell" }];
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const post = await getPost((await params).slug);
  return post
    ? { title: `${post.title} | Helping Hands Solutions`, description: post.excerpt }
    : {};
}

export default async function PostPage({ params }: PageProps<"/blog/[slug]">) {
  const post = await getPost((await params).slug);
  if (!post) notFound();

  return (
    <article className="mx-auto w-full max-w-3xl px-4 pb-24 pt-12 sm:px-8 lg:pt-24">
      <Link href="/blog" className="text-lg underline hover:text-brand-red">
        ← All posts
      </Link>
      <time dateTime={post.date} className="mt-10 block text-black/60">
        {formatDate(post.date)}
      </time>
      <h1 className="mt-3 font-serif text-5xl font-bold leading-[1.1] sm:text-6xl">{post.title}</h1>
      <div className="mt-10 space-y-6 text-xl leading-relaxed">
        {post.body.map((para, i) => (
          <p key={i}>
            <RichText text={para} />
          </p>
        ))}
      </div>
    </article>
  );
}
