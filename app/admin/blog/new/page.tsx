import { Suspense } from "react";
import AdminLoading from "../../AdminLoading";
import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import PostForm from "../PostForm";

// Each admin page has its own <Suspense> below the shared /admin layout, so
// client navigations between admin pages show a fallback instead of blocking.
export default function NewPostPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <NewPostPageContent />
    </Suspense>
  );
}

async function NewPostPageContent() {
  await requireAdmin();
  return (
    <>
      <Link href="/admin/blog" className="text-lg underline hover:text-brand-red">← All posts</Link>
      <h1 className="mt-6 font-serif text-5xl font-bold">New post</h1>
      <PostForm />
    </>
  );
}
