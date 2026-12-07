# Admin Dashboard: Plan & Status

Last updated 2026-12-06 · Branch: `feature/email-login` (not committed yet)

**Goal:** the owner logs in at `/admin`, sees how many people visit the site, and edits site content (prices, courses, FAQ, blog) without touching code or redeploying.

Legend: ✅ done · 🟡 partly done · ⬜ not started

---

## 1. Status at a glance

| Area | Status | Notes |
|---|---|---|
| Admin login (email + password, signed cookie) | ✅ | Built earlier (`lib/session.ts`, `lib/auth-token.ts`, `proxy.ts`) |
| Visit tracking | ✅ | Page views, visitors, top pages, referring sites |
| Dashboard with visit stats | ✅ | `/admin` |
| Courses & pricing editor | ✅ | `/admin/courses` (edits the 4 existing courses) |
| FAQ editor | ✅ | `/admin/faq`: add, edit, delete, reorder |
| Blog editor | ✅ | `/admin/blog`: write, edit, delete posts |
| Public pages show edited content right away | ✅ | Pricing, Courses, Contact form, FAQ, Blog |
| Content storage | 🟡 | JSON files in `.data/`. Works locally or on one server, **not on Vercel** (§4) |
| Database (Postgres) for production | ⬜ | **Needed before deploying to Vercel** |
| Photo uploads / media library | ⬜ | |
| Site settings (phone, email, Facebook URL) | ⬜ | |
| Home & About page text editing | ⬜ | |
| Schedule / booking requests | ⬜ | See PLAN.md §5 |

---

## 2. Done ✅

### Admin area
```
/admin                 Dashboard: visit stats + links to each editor
/admin/courses         Name, icon, description, price, price note, class length,
                       "What's included", "Most popular" badge (only one course at a time)
/admin/faq             Add, edit, delete (asks to confirm), move up/down
/admin/blog            List of posts → New post / Edit / View
/admin/blog/new        Title, web address (made from the title if blank), date, summary, text
/admin/blog/[slug]     Edit or delete a post
```
- The admin has its own top bar instead of the public site menu: logo + "Admin", Dashboard · Courses & pricing · FAQ · Blog, a **Main website** button (back to the home page), and Log out.
- Every admin page **and** every save action checks the session on the server, not only the proxy.
- All input is checked on the server: required fields, length limits, valid price/date, unique blog address.
- If a save fails validation, the error shows next to the Save button and **what you typed is kept**.
- Leave a course's price blank to show "Contact for pricing".
- FAQ answers and blog text support links: `[pricing page](/pricing)`. Anything else, including HTML, is shown as plain text and never runs.

### Visit tracking
- Each public page view is sent to `/api/track` from a small script in the site layout (`VisitTracker`).
- Dashboard shows: page views today / 7 days / 30 days, visitors 7 / 30 days, a 14-day bar chart, top pages, and top referring sites (e.g. google.com).
- **Not counted:** `/admin` and `/login` pages, the owner while logged in, and known bots and crawlers.
- Privacy: no cookies, no IP addresses, no names. A random ID in the browser's `sessionStorage` (cleared when the tab closes) is what counts as one "visitor".
- Days are counted in Eastern time (America/New_York).

### How edits reach the live site
- Saved content goes to `.data/courses.json`, `.data/faqs.json`, `.data/posts.json`. Until something is saved, the defaults in `app/data/*.ts` are used.
- Public pages stay fast and pre-built. Saving in admin clears the cache for that content (`updateTag`), so the next page load shows the change with no redeploy.
- Blog post pages are built on their first visit and cached after that. This avoids a Next.js quirk where pre-built posts showed old text right after an edit.

### Tested (production build, real browser)
All of these pass:
- Signed-out `/admin` redirects to `/login`; login works.
- Visitor traffic shows on the dashboard (views, top pages, Google referrer); the owner's own browsing isn't counted.
- Course price/length/description edits appear on `/pricing` and `/courses`; a bad price shows an error and keeps the typed text.
- FAQ add (form clears after), move up, delete; new question and its link show on `/faq`.
- Blog: create → appears on `/blog` and its own page; HTML in the text shows as text; edit an existing post several times → live page updates every time; delete → page is gone.
- `npm run build`, `npm run lint`, and TypeScript all pass.

---

## 3. Not done yet ⬜ (next steps, in order)

1. [ ] **Move storage to a database** (Neon or Supabase Postgres). Required for Vercel (see §4). Only `lib/content.ts` and `lib/visits.ts` need to change.
2. [ ] Try it locally with the real login. Set `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `SESSION_SECRET` in `.env` (see PLAN.md §1), run `npm run dev`, and visit `/login`.
3. [ ] Commit this work and include it in the pull request to `main`.
4. [ ] Settings editor: business name, phone, email, Facebook URL, service area.
5. [ ] Photo uploads and a media library (JPEG/PNG/WebP, 5 MB max, alt text required).
6. [ ] Edit Home and About page text.
7. [ ] Add or remove whole courses. Today the editor only edits the existing four, because the header's Courses menu links to them by ID.
8. [ ] Store contact-form inquiries and list them in admin (today they're only emailed).
9. [ ] Schedule and booking requests (`/admin/schedule`, `/admin/requests`); see PLAN.md §5.
10. [ ] Visit stats extras: pick a date range, export to CSV, delete visits older than 1 year, rate-limit `/api/track` against spam.
11. [ ] Login hardening: rate limiting, more than one admin account, password reset.
12. [ ] Undo / version history for edits.
13. [ ] Small: the site header shows "Log in" even when you're already logged in. Show "Admin" instead.

---

## 4. Important limitation: where data is stored

Content and visits are saved as files in `.data/` on the server. This works for:
- local development (`npm run dev`)
- one server you run yourself (`npm run build && npm start`)

It **does not work on Vercel**: the file system there is read-only and reset on every deploy, so saves would fail and visit counts would be lost. Move to Postgres (step 1 above) before deploying.

Also:
- `.data/` is in `.gitignore`. Back it up if you rely on it. Delete it to reset everything to the defaults in `app/data/`.
- Make edits in `/admin`, not by editing `.data/*.json` by hand. Hand edits aren't picked up until the server restarts, because only admin saves clear the cache.

---

## 5. Files

| File | Purpose |
|---|---|
| `lib/content.ts` | Read/save courses, FAQ, posts (cached; cache cleared on save) |
| `lib/visits.ts` | Record visits; calculate dashboard stats |
| `lib/session.ts` | `requireAdmin()`, which now always runs at request time |
| `app/api/track/route.ts` | Receives page views; filters bots, the owner, and admin pages |
| `app/components/VisitTracker.tsx` | Sends a page view on each page change |
| `app/components/RichText.tsx` | Renders `[text](link)` links safely |
| `app/admin/layout.tsx`, `AdminNav.tsx` | Admin nav bar and Log out |
| `app/admin/actions.ts` | All save/delete/reorder actions (each checks the session) |
| `app/admin/AdminForm.tsx` | Form wrapper: "Saving…" / "Saved" / error, keeps input on error |
| `app/admin/ConfirmButton.tsx` | Buttons with an "Are you sure?" prompt |
| `app/admin/page.tsx` | Dashboard |
| `app/admin/courses/page.tsx` | Courses & pricing editor |
| `app/admin/faq/page.tsx` | FAQ editor |
| `app/admin/blog/*` | Blog list, new post, edit post, shared `PostForm` |
| `app/data/faqs.ts` | Default FAQ content (moved out of `app/faq/page.tsx`) |
| `app/data/courses.ts`, `posts.ts` | Default content + types |
