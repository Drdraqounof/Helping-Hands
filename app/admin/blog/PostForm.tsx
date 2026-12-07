import type { Post } from "@/app/data/posts";
import AdminForm, { inputClass } from "../AdminForm";
import { savePost } from "../actions";

// Used by both "New post" (post undefined) and "Edit post".
export default function PostForm({ post }: { post?: Post }) {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });

  return (
    <AdminForm
      action={savePost.bind(null, post?.slug ?? null)}
      submitLabel={post ? "Save changes" : "Publish post"}
      className="mt-8 max-w-4xl rounded-lg bg-white p-8 shadow-sm ring-1 ring-black/5"
    >
      <label className="text-lg font-semibold">
        Title
        <input name="title" required maxLength={150} defaultValue={post?.title} className={inputClass} />
      </label>
      <div className="grid gap-5 sm:grid-cols-[2fr_1fr]">
        <label className="text-lg font-semibold">
          Web address
          <span className="mt-2 flex items-center rounded-md border border-black/15 bg-panel pl-4 focus-within:border-brand-red">
            <span className="text-lg font-normal text-black/60">/blog/</span>
            <input
              name="slug"
              maxLength={80}
              defaultValue={post?.slug}
              placeholder="made from the title if left blank"
              className="w-full rounded-r-md bg-white px-2 py-3 text-lg font-normal outline-none"
            />
          </span>
        </label>
        <label className="text-lg font-semibold">
          Date
          <input name="date" type="date" required defaultValue={post?.date ?? today} className={inputClass} />
        </label>
      </div>
      <label className="text-lg font-semibold">
        Summary <span className="font-normal text-black/60">(shown on the blog list)</span>
        <textarea name="excerpt" required maxLength={300} rows={2} defaultValue={post?.excerpt} className={inputClass} />
      </label>
      <label className="text-lg font-semibold">
        Post text
        <span className="mt-1 block text-sm font-normal text-black/60">
          Leave a blank line between paragraphs. To add a link, write [link text](/page).
        </span>
        <textarea
          name="body"
          required
          maxLength={20000}
          rows={14}
          defaultValue={post?.body.join("\n\n")}
          className={inputClass}
        />
      </label>
    </AdminForm>
  );
}
