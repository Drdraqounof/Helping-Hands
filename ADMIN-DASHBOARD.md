# Admin Dashboard: Plan & Status

Last updated 2026-12-07 · Branch: `feature/email-login`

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
| Links editor | ✅ | `/admin/links`: social pages, email, phone in the header and phone menu |
| Public pages show edited content right away | ✅ | Pricing, Courses, Contact form, FAQ, Blog |
| Database (Neon Postgres) | ✅ | Used whenever `DATABASE_URL` is set; local files otherwise (§4) |
| Photo uploads / media library | ⬜ | |
| Site settings (phone, email, Facebook URL) | ⬜ | |
| Home & About page text editing | ⬜ | |
| Schedule / booking requests | ⬜ | See PLAN.md §5 |

---

## 2. Done ✅

### Admin area
```
/admin                 Dashboard: visit stats + links to each editor
/admin/courses         Name, icon (picked from pictures), description, price, price note, class length,
                       "What's included", "Most popular" badge (only one course at a time)
/admin/faq             Add, edit, delete (asks to confirm), move up/down
/admin/blog            List of posts → New post / Edit / View
/admin/blog/new        Title, web address (made from the title if blank), date, summary, text
/admin/blog/[slug]     Edit or delete a post
/admin/links           Add, edit, reorder, delete links (Facebook, Instagram, YouTube, TikTok,
                       LinkedIn, X, email, phone, other website). First 3 show as header icons;
                       all show in the phone menu. Addresses are checked: web links must be
                       http(s), emails and phone numbers must look real.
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

### Security limits
- **Login:** after 5 wrong passwords from one visitor, login pauses for up to 15 minutes. After 100 wrong tries an hour site-wide, it pauses for everyone (stops guessing from many computers).
- **Contact form:** 3 messages per visitor every 10 minutes, 10 a day; 100 a day for the whole site.
- **Visit counting:** 30 page views per visitor a minute, 300 a day; 20,000 a day site-wide. Extra visits are ignored.
- Counts are kept in the `rate_limits` table. Visitors are told apart by a scrambled (hashed) fingerprint of their address; real IP addresses are never stored.
- No other website can show these pages inside a frame (`X-Frame-Options: DENY`, set in `next.config.ts`).

### How edits reach the live site
- Saved content goes to the `site_content` table in Postgres (or `.data/*.json` when there's no `DATABASE_URL`). Until something is saved, the defaults in `app/data/*.ts` are used.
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

1. [ ] **In Vercel**, make sure these are set under Settings → Environment Variables, then redeploy: `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `SESSION_SECRET`.
2. [ ] Merge the database pull request into `main`.
3. [ ] Use your real email and a new, strong admin password for the live site.
4. [ ] Settings editor: business name, service area. (Phone, email and Facebook are now in `/admin/links`.)
5. [ ] Photo uploads and a media library (JPEG/PNG/WebP, 5 MB max, alt text required).
6. [ ] Edit Home and About page text.
7. [ ] Add or remove whole courses. Today the editor only edits the existing four, because the header's Courses menu links to them by ID.
8. [ ] Store contact-form inquiries and list them in admin (today they're only emailed).
9. [ ] Schedule and booking requests (`/admin/schedule`, `/admin/requests`); see PLAN.md §5.
10. [ ] Visit stats extras: pick a date range, export to CSV, delete visits older than 1 year. (Rate limiting `/api/track` is done; see §2.)
11. [ ] Login hardening: more than one admin account, password reset. (Rate limiting is done; see §2.)
12. [ ] Undo / version history for edits.
13. [ ] Small: the site header shows "Log in" even when you're already logged in. Show "Admin" instead.

---

## 4. Where data is stored

- **With `DATABASE_URL` set** (Vercel, and locally when it's in `.env`): Neon Postgres.
  - `site_content` holds courses, FAQ and posts, one JSON row each.
  - `visits` holds one row per page view.
  - Both tables are created automatically on first use (`lib/db.ts`).
- **Without `DATABASE_URL`:** JSON files in `.data/` (gitignored). That's fine for local development, but it doesn't work on Vercel, where saves would fail.
- Your local `.env` points at the same database as the live site (if Vercel uses the same `DATABASE_URL`), so edits made locally show up live too.
- Make edits in `/admin`, not directly in the database: only admin saves clear the page cache.

## 5. Files

| File | Purpose |
|---|---|
| `lib/db.ts` | Neon Postgres connection; creates the tables on first use |
| `lib/content.ts` | Read/save courses, FAQ, posts (cached; cache cleared on save) |
| `lib/visits.ts` | Record visits; calculate dashboard stats |
| `lib/rate-limit.ts` | Limits for login tries, contact messages and visit counting |
| `lib/session.ts` | `requireAdmin()`, which now always runs at request time |
| `app/api/track/route.ts` | Receives page views; filters bots, the owner, and admin pages |
| `app/components/VisitTracker.tsx` | Sends a page view on each page change |
| `app/components/RichText.tsx` | Renders `[text](link)` links safely |
| `app/admin/layout.tsx`, `AdminNav.tsx` | Admin nav bar and Log out |
| `app/admin/actions.ts` | All save/delete/reorder actions (each checks the session) |
| `app/admin/AdminForm.tsx` | Form wrapper: "Saving…" / "Saved" / error, keeps input on error |
| `app/admin/ConfirmButton.tsx` | Buttons with an "Are you sure?" prompt |
| `app/admin/page.tsx` | Dashboard |
| `app/admin/VisitsChart.tsx` | 14-day page views chart (Recharts): bars grow in; click a day to see its page views and visitors |
| `app/admin/SharePie.tsx` | Pie charts for top pages and referring sites (Recharts): sweep in; click a slice or list row to pull it out and see its numbers |
| `app/admin/useReducedMotion.ts` | Turns chart animation off for people who set "reduce motion" on their device |
| `app/admin/courses/page.tsx` | Courses & pricing editor |
| `app/admin/faq/page.tsx` | FAQ editor |
| `app/admin/links/page.tsx` | Links editor |
| `app/data/links.ts`, `app/components/LinkIcon.tsx` | Default links, link types, and their icons |
| `app/admin/blog/*` | Blog list, new post, edit post, shared `PostForm` |
| `app/data/faqs.ts` | Default FAQ content (moved out of `app/faq/page.tsx`) |
| `app/data/courses.ts`, `posts.ts` | Default content + types |
