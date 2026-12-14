import { Suspense } from "react";
import AdminLoading from "../AdminLoading";
import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { readCourses } from "@/lib/content";
import AdminForm, { inputClass } from "../AdminForm";
import { saveCourse } from "../actions";
import CourseIcon from "../../components/CourseIcon";
import type { Course } from "../../data/courses";

const icons: { value: Course["icon"]; label: string }[] = [
  { value: "heart", label: "Heart" },
  { value: "cross", label: "First aid cross" },
  { value: "aed", label: "AED" },
  { value: "pulse", label: "Pulse line" },
];

// Each admin page has its own <Suspense> below the shared /admin layout, so
// client navigations between admin pages show a fallback instead of blocking.
export default function AdminCoursesPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AdminCoursesPageContent />
    </Suspense>
  );
}

async function AdminCoursesPageContent() {
  await requireAdmin();
  const courses = await readCourses();

  return (
    <>
      <h1 className="font-serif text-5xl font-bold">Courses &amp; pricing</h1>
      <p className="mt-4 max-w-3xl text-lg text-black/70">
        Changes show on the{" "}
        <Link href="/pricing" className="underline hover:text-brand-red">Pricing</Link> and{" "}
        <Link href="/courses" className="underline hover:text-brand-red">Courses</Link> pages and in the
        contact form as soon as you save. Leave the price blank to show &ldquo;Contact for pricing&rdquo;.
      </p>

      <div className="mt-10 grid gap-8 2xl:grid-cols-2">
        {courses.map((c) => (
          <section key={c.id} className="rounded-lg bg-white p-8 shadow-sm ring-1 ring-black/5">
            <h2 className="font-serif text-3xl font-bold">{c.name}</h2>
            <AdminForm action={saveCourse.bind(null, c.id)} className="mt-6">
              <label className="text-lg font-semibold">
                Name
                <input name="name" required maxLength={80} defaultValue={c.name} className={inputClass} />
              </label>
              <fieldset>
                <legend className="text-lg font-semibold">Icon</legend>
                <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {icons.map((i) => (
                    <label
                      key={i.value}
                      className="flex cursor-pointer flex-col items-center gap-2 rounded-lg text-center border border-black/15 bg-white p-4 text-base transition-colors hover:border-brand-red/50 has-checked:border-brand-red has-checked:bg-brand-red/5 has-checked:ring-2 has-checked:ring-brand-red/30 has-focus-visible:ring-2 has-focus-visible:ring-brand-red/40"
                    >
                      <input type="radio" name="icon" value={i.value} defaultChecked={c.icon === i.value} required className="sr-only" />
                      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-red/10 text-brand-red">
                        <CourseIcon icon={i.value} />
                      </span>
                      {i.label}
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="text-lg font-semibold">
                Description
                <textarea name="description" required maxLength={600} rows={3} defaultValue={c.description} className={inputClass} />
              </label>
              <div className="grid gap-5 sm:grid-cols-3">
                <label className="text-lg font-semibold">
                  Price ($)
                  <input
                    name="price"
                    inputMode="decimal"
                    placeholder="Contact for pricing"
                    defaultValue={c.price ?? ""}
                    className={inputClass}
                  />
                </label>
                <label className="text-lg font-semibold">
                  Price note
                  <input name="priceNote" maxLength={40} placeholder="per person" defaultValue={c.priceNote ?? ""} className={inputClass} />
                </label>
                <label className="text-lg font-semibold">
                  Class length
                  <input name="duration" maxLength={40} placeholder="e.g. 3 hours" defaultValue={c.duration ?? ""} className={inputClass} />
                </label>
              </div>
              <label className="text-lg font-semibold">
                What&apos;s included <span className="font-normal text-black/60">(one per line)</span>
                <textarea name="includes" rows={4} defaultValue={c.includes.join("\n")} className={inputClass} />
              </label>
              <label className="flex items-center gap-3 text-lg">
                {/* key: refresh the box when saving another course un-features this one */}
                <input key={String(!!c.featured)} type="checkbox" name="featured" defaultChecked={!!c.featured} className="h-5 w-5 accent-brand-red" />
                Show the &ldquo;Most popular&rdquo; badge (only one course can have it)
              </label>
            </AdminForm>
          </section>
        ))}
      </div>
    </>
  );
}
