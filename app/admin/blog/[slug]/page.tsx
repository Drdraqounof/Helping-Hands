import { Suspense } from "react";
import AdminLoading from "../../AdminLoading";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/session";
import { readPosts } from "@/lib/content";
import ConfirmButton from "../../ConfirmButton";
import { deletePost } from "../../actions";
import PostForm from "../PostForm";

// Each admin page has its own <Suspense> below the shared /admin layout, so
// client navigations between admin pages show a fallback instead of blocking.
export default function EditPostPage({ params }: PageProps<"/admin/blog/[slug]">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <EditPostPageContent params={params} />
    </Suspense>
  );
}

async function EditPostPageContent({ params }: Pick<PageProps<"/admin/blog/[slug]">, "params">) {
  await requireAdmin();
  const { slug } = await params;
  const post = (await readPosts()).find((p) => p.slug === slug);
  if (!post) notFound();

  return (
    <>
      <Link href="/admin/blog" className="text-lg underline hover:text-brand-red">← All posts</Link>
      <div className="mt-6 flex max-w-4xl flex-wrap items-end justify-between gap-4">
        <h1 className="font-serif text-5xl font-bold">Edit post</h1>
        <div className="flex items-center gap-4">
          <Link href={`/blog/${post.slug}`} className="text-lg underline hover:text-brand-red">View on site</Link>
          <form action={deletePost.bind(null, post.slug)}>
            <ConfirmButton confirm={`Delete "${post.title}"? This can't be undone.`} className="text-brand-red">
              Delete post
            </ConfirmButton>
          </form>
        </div>
      </div>
      {/* key: reload the form's fields if the post is renamed */}
      <PostForm key={post.slug} post={post} />
    </>
  );
}
