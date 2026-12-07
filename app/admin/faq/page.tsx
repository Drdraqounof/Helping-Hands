import { Suspense } from "react";
import AdminLoading from "../AdminLoading";
import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { readFaqs } from "@/lib/content";
import AdminForm, { inputClass } from "../AdminForm";
import ConfirmButton from "../ConfirmButton";
import { addFaq, deleteFaq, moveFaq, saveFaq } from "../actions";

const linkHelp = (
  <span className="mt-1 block text-sm font-normal text-black/60">
    To add a link, write [link text](/page), e.g. [pricing page](/pricing)
  </span>
);

// Each admin page has its own <Suspense> below the shared /admin layout, so
// client navigations between admin pages show a fallback instead of blocking.
export default function AdminFaqPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AdminFaqPageContent />
    </Suspense>
  );
}

async function AdminFaqPageContent() {
  await requireAdmin();
  const faqs = await readFaqs();

  return (
    <>
      <h1 className="font-serif text-5xl font-bold">FAQ</h1>
      <p className="mt-4 max-w-3xl text-lg text-black/70">
        Questions show on the <Link href="/faq" className="underline hover:text-brand-red">FAQ page</Link> in
        this order.
      </p>

      <ol className="mt-10 grid gap-6">
        {faqs.map((f, i) => (
          <li key={f.id} className="rounded-lg bg-white p-8 shadow-sm ring-1 ring-black/5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <span className="text-lg text-black/60">Question {i + 1} of {faqs.length}</span>
              <div className="flex flex-wrap gap-2">
                <form action={moveFaq.bind(null, f.id, "up")}>
                  <ConfirmButton label="Move up" className={i === 0 ? "invisible" : ""}>↑ Up</ConfirmButton>
                </form>
                <form action={moveFaq.bind(null, f.id, "down")}>
                  <ConfirmButton label="Move down" className={i === faqs.length - 1 ? "invisible" : ""}>↓ Down</ConfirmButton>
                </form>
                <form action={deleteFaq.bind(null, f.id)}>
                  <ConfirmButton confirm={`Delete "${f.q}"?`} className="text-brand-red">
                    Delete
                  </ConfirmButton>
                </form>
              </div>
            </div>
            <AdminForm action={saveFaq.bind(null, f.id)}>
              <label className="text-lg font-semibold">
                Question
                <input name="q" required maxLength={200} defaultValue={f.q} className={inputClass} />
              </label>
              <label className="text-lg font-semibold">
                Answer
                <textarea name="a" required maxLength={2000} rows={3} defaultValue={f.a} className={inputClass} />
                {linkHelp}
              </label>
            </AdminForm>
          </li>
        ))}
      </ol>

      <section className="mt-10 rounded-lg bg-panel p-8">
        <h2 className="font-serif text-3xl font-bold">Add a question</h2>
        <AdminForm action={addFaq} submitLabel="Add question" resetOnSave className="mt-6">
          <label className="text-lg font-semibold">
            Question
            <input name="q" required maxLength={200} className={inputClass} />
          </label>
          <label className="text-lg font-semibold">
            Answer
            <textarea name="a" required maxLength={2000} rows={3} className={inputClass} />
            {linkHelp}
          </label>
        </AdminForm>
      </section>
    </>
  );
}
