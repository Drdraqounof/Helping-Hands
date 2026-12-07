import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { formatDate } from "../data/posts";
import { getPosts } from "@/lib/content";

export const metadata: Metadata = {
  title: "Blog | Helping Hands Solutions",
  description: "Safety tips, class updates, and stories from Helping Hands Solutions.",
};

// Stock photos: CC0 public domain via Openverse/rawpixel (no credit required)
const gallery = [
  {
    src: "/images/blog-gallery-community.webp",
    alt: "Community members of all ages practicing chest compressions on manikins at a table",
  },
  {
    src: "/images/blog-gallery-kids.webp",
    alt: "Kids gathered around an instructor learning CPR and how to use an AED trainer",
  },
  {
    src: "/images/blog-gallery-coaching.webp",
    alt: "Instructor kneeling beside a student and pointing out hand placement on a CPR manikin",
  },
  {
    src: "/images/blog-gallery-practice.webp",
    alt: "Smiling instructor watching a busy CPR class practice compressions",
  },
  {
    src: "/images/blog-gallery-youth.webp",
    alt: "Young students taking turns practicing CPR on manikins with their instructor",
  },
  {
    src: "/images/blog-gallery-instructor.webp",
    alt: "Instructor coaching a student through chest compressions during a CPR class",
  },
];

export default async function BlogPage() {
  const posts = await getPosts();

  return (
    <section className="mx-auto w-full max-w-[1800px] px-4 pb-24 pt-12 sm:px-8 lg:px-12 lg:pt-32">
      <p className="text-lg tracking-wide">BLOG</p>
      <h1 className="mt-6 font-serif text-5xl font-bold leading-[1.1] sm:text-6xl lg:text-7xl 2xl:text-8xl">
        News &amp; safety tips
      </h1>

      {posts.length === 0 ? (
        <p className="mt-12 text-2xl">No posts yet. Check back soon!</p>
      ) : (
        <ul className="mt-16 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {posts.map((post) => (
            <li key={post.slug}>
              <Link
                href={`/blog/${post.slug}`}
                className="block h-full rounded-lg bg-white p-8 shadow-sm ring-1 ring-black/5 transition-shadow hover:shadow-md"
              >
                <time dateTime={post.date} className="text-black/60">
                  {formatDate(post.date)}
                </time>
                <h2 className="mt-3 font-serif text-3xl font-bold">{post.title}</h2>
                <p className="mt-4 text-lg leading-relaxed text-black/75">{post.excerpt}</p>
                <span className="mt-6 inline-block text-lg underline">Read more</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-24">
        <h2 className="font-serif text-4xl font-bold leading-[1.1] sm:text-6xl">
          Moments from class
        </h2>
        <p className="mt-6 max-w-3xl text-xl leading-relaxed sm:text-2xl">
          Learning CPR doesn&apos;t have to feel scary. Here&apos;s what our
          classes look like: hands-on practice, lots of encouragement, and
          plenty of smiles.
        </p>
        <ul className="mt-12 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {gallery.map((photo) => (
            <li key={photo.src}>
              <Image
                src={photo.src}
                alt={photo.alt}
                width={1024}
                height={681}
                sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw"
                className="h-auto w-full rounded-md"
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
