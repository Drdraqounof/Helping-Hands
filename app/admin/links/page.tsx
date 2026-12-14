import { Suspense } from "react";
import AdminLoading from "../AdminLoading";
import { requireAdmin } from "@/lib/session";
import { readLinks } from "@/lib/content";
import AdminForm, { inputClass } from "../AdminForm";
import ConfirmButton from "../ConfirmButton";
import { addLink, deleteLink, moveLink, saveLink } from "../actions";
import LinkIcon from "../../components/LinkIcon";
import { HEADER_LINK_LIMIT, LINK_KINDS, displayAddress, type LinkKind, type SiteLink } from "../../data/links";

const kinds = Object.entries(LINK_KINDS) as [LinkKind, (typeof LINK_KINDS)[LinkKind]][];

// Each admin page has its own <Suspense> below the shared /admin layout, so
// client navigations between admin pages show a fallback instead of blocking.
export default function AdminLinksPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AdminLinksPageContent />
    </Suspense>
  );
}

async function AdminLinksPageContent() {
  await requireAdmin();
  const links = await readLinks();

  return (
    <>
      <h1 className="font-serif text-5xl font-bold">Links</h1>
      <p className="mt-4 max-w-3xl text-lg text-black/70">
        Your social pages, email and phone. The first {HEADER_LINK_LIMIT} show as icons in the site header; all of
        them show in the phone menu, in this order.
      </p>

      {links.length === 0 && <p className="mt-10 text-lg text-black/60">No links yet. Add one below.</p>}

      <ol className="mt-10 grid gap-6">
        {links.map((l, i) => (
          <li key={l.id} className="rounded-lg bg-white p-8 shadow-sm ring-1 ring-black/5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <span className="flex items-center gap-3 text-lg">
                <LinkIcon kind={l.kind} className="h-6 w-6 text-brand-red" />
                <span className="font-semibold">{l.label}</span>
                <span className="text-black/60">
                  {i < HEADER_LINK_LIMIT ? "· in header and phone menu" : "· in phone menu"}
                </span>
              </span>
              <div className="flex flex-wrap gap-2">
                <form action={moveLink.bind(null, l.id, "up")}>
                  <ConfirmButton label="Move up" className={i === 0 ? "invisible" : ""}>↑ Up</ConfirmButton>
                </form>
                <form action={moveLink.bind(null, l.id, "down")}>
                  <ConfirmButton label="Move down" className={i === links.length - 1 ? "invisible" : ""}>↓ Down</ConfirmButton>
                </form>
                <form action={deleteLink.bind(null, l.id)}>
                  <ConfirmButton confirm={`Delete the ${l.label} link?`} className="text-brand-red">
                    Delete
                  </ConfirmButton>
                </form>
              </div>
            </div>
            <AdminForm action={saveLink.bind(null, l.id)}>
              <LinkFields link={l} />
            </AdminForm>
          </li>
        ))}
      </ol>

      <section className="mt-10 rounded-lg bg-panel p-8">
        <h2 className="font-serif text-3xl font-bold">Add a link</h2>
        <AdminForm action={addLink} submitLabel="Add link" resetOnSave className="mt-6">
          <LinkFields />
        </AdminForm>
      </section>
    </>
  );
}

function LinkFields({ link }: { link?: SiteLink }) {
  return (
    <>
      <fieldset>
        <legend className="text-lg font-semibold">Type</legend>
        <div className="mt-2 grid grid-cols-3 gap-3 sm:grid-cols-5 xl:grid-cols-9">
          {kinds.map(([value, k]) => (
            <label
              key={value}
              className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-black/15 bg-white p-3 text-center text-sm transition-colors hover:border-brand-red/50 has-checked:border-brand-red has-checked:bg-brand-red/5 has-checked:ring-2 has-checked:ring-brand-red/30 has-focus-visible:ring-2 has-focus-visible:ring-brand-red/40"
            >
              <input
                type="radio"
                name="kind"
                value={value}
                defaultChecked={link ? link.kind === value : value === "facebook"}
                required
                className="sr-only"
              />
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-red/10 text-brand-red">
                <LinkIcon kind={value} className="h-5 w-5" />
              </span>
              {k.name}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-5 sm:grid-cols-[2fr_1fr]">
        <label className="text-lg font-semibold">
          Address
          <input
            name="address"
            required
            maxLength={300}
            defaultValue={link ? displayAddress(link) : ""}
            placeholder="https://www.facebook.com/your-page"
            className={inputClass}
          />
          <span className="mt-1 block text-sm font-normal text-black/60">
            A web address for social pages and websites, an email address for Email, or a number for Phone.
          </span>
        </label>
        <label className="text-lg font-semibold">
          Name <span className="font-normal text-black/60">(optional)</span>
          <input name="label" maxLength={40} defaultValue={link?.label ?? ""} placeholder="e.g. Facebook" className={inputClass} />
          <span className="mt-1 block text-sm font-normal text-black/60">Left blank, the type&apos;s name is used.</span>
        </label>
      </div>
    </>
  );
}
