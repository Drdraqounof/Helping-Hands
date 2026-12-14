# Helping Hands Solutions — Website Plan

Last updated 2026-12-01. What's been built so far, what's still open, and the next big pieces of work: pricing research, the admin dashboard, and a class calendar visitors can use to pick a date.

---

## 1. Done so far

### Branches
All work after the first build lives on feature branches. **Nothing beyond the first site build has been merged into `main` yet**, and the site isn't deployed.

| Branch | What it adds |
|---|---|
| `main` | Initial site build (Home, About, Pricing, FAQ) |
| `feature/pages` | Contact, Courses, and Blog pages |
| `feature/admin` | Admin login and dashboard shell |
| `feature/stock-images` | Free (CC0) stock photos on the Pricing page |
| `feature/email-login` | Admin login requires email + password; CPR photo gallery on the Blog page |

Each branch builds on the one before it, so `feature/email-login` contains all of the above. Next step: open one pull request from `feature/email-login` into `main`.

### Pages
| Page | Route | Status |
|---|---|---|
| Home | `/` | Built |
| About | `/about` | Built |
| Courses | `/courses` | Built: one section per course |
| Pricing | `/pricing` | Built: course cards, group/on-site section, 2 stock photos. **All prices show "Contact for pricing".** |
| FAQ | `/faq` | Built |
| Contact | `/contact` | Built: inquiry form that emails through Resend, with a hidden honeypot field against spam bots |
| Blog | `/blog`, `/blog/[slug]` | Built: post list, post pages, "Moments from class" photo gallery (6 CC0 photos) |
| Login | `/login` | Built: email + password, checked against `ADMIN_EMAIL` / `ADMIN_PASSWORD` |
| Admin | `/admin` | Dashboard with visit stats, plus editors for courses & pricing, FAQ, and blog. File storage for now. Status and next steps in **ADMIN-DASHBOARD.md**. |

### Email (Resend): current state
- The contact form sends through Resend's API (`app/contact/actions.ts`). In dev without settings, it logs submissions to the console instead.
- The Resend API key works (it's a send-only key), but **`.env` isn't set up correctly**: it holds `resend_key:"re_..."` instead of the names the app reads. It's also missing the admin login settings.
- Plan for now (no domain yet):
  - Create the Resend account with **helpinghands@gmail.com**. Without a verified domain, Resend only delivers to the account's own email address.
  - Send **from** `Helping Hands <onboarding@resend.dev>`. Gmail addresses can't be used as the sender.
  - Replies go straight to the visitor, because the form sets their email as reply-to.

Correct `.env`:
```
RESEND_API_KEY=re_...            # key from the helpinghands@gmail.com Resend account
CONTACT_TO_EMAIL=helpinghands@gmail.com
CONTACT_FROM_EMAIL=Helping Hands <onboarding@resend.dev>

ADMIN_EMAIL=...
ADMIN_PASSWORD=...
SESSION_SECRET=...               # 32+ random characters (see .env.example)
```

---

## 2. To do: quick fixes and content gaps

- [ ] Fix `.env` as shown above, then send one test inquiry and confirm it reaches helpinghands@gmail.com.
- [ ] Merge `feature/email-login` into `main`.
- [ ] Replace the home hero photo (the current one is a phone screenshot).
- [x] Real logo file (`public/logo.png`).
- [ ] Favicon made from the logo.
- [ ] Real Facebook page URL in the header: the owner can now set it in `/admin/links` (it still points to facebook.com until then).
- [ ] Mobile menu: nav links are hidden on small screens today.
- [ ] Footer: service area, phone, email, social links, copyright.
- [ ] About page: founder bio and photo, credentials, mission.
- [ ] FAQ: confirm the certifying organization and how long certification lasts.
- [ ] Contact form: also send the visitor a confirmation email, and add basic rate limiting.
- [ ] SEO: Open Graph image, `sitemap.xml`, `robots.txt`.
- [ ] Deploy to Vercel.

---

## 3. To do: pricing and competitor comparison

**Goal:** set real prices that are competitive locally, then put them on the site.

### Steps
1. **Collect competitor prices.** For each provider, record the course, price per person, group price, class length, certifying body, in-person vs. blended, and whether they come on-site.
2. **Decide our prices** for each course, plus group discounts and the on-site travel fee (if any).
3. **Enter them** in `app/data/courses.ts` (`price`, `duration`) for now. They move into the admin dashboard later (section 4).
4. Optional: add a short "Why choose us" comparison block on `/pricing` covering on-site classes, small groups, and LPN instructor. Don't name competitors or show their prices on the site.

### Who to compare against
- American Red Cross classes in the area
- American Heart Association training centers nearby
- Local independent CPR instructors and training companies
- Community colleges, hospitals, and fire departments that offer public classes

### Comparison sheet (fill in)
| Provider | Course | Price / person | Group price | Length | Cert body | On-site? | Source / date checked |
|---|---|---|---|---|---|---|---|
| | CPR & AED | | | | | | |
| | First Aid | | | | | | |
| | CPR, AED & First Aid | | | | | | |
| | BLS | | | | | | |

### Our prices (to decide)
| Course | Price / person | Group rate | Class length |
|---|---|---|---|
| CPR & AED | | | |
| First Aid | | | |
| CPR, AED & First Aid | | | |
| BLS for Healthcare Providers | | | |
| On-site travel fee | | | |

---

## 4. To do: admin dashboard

**Goal:** the owner logs in at `/admin` and updates prices, classes, the schedule, FAQs, photos, and blog posts with no code and no redeploy.

### Already done (details in ADMIN-DASHBOARD.md)
- Email + password login and a signed session cookie (`lib/session.ts`, `lib/auth-token.ts`)
- `/admin` protected by `proxy.ts` and by `requireAdmin()` on every page and action
- Dashboard with site visit stats (`/admin`)
- Editors for courses & pricing, FAQ, and blog posts. Changes show on the live site with no redeploy.
- Storage is JSON files in `.data/` for now. **Move to Postgres before deploying to Vercel.**

### Stack
| Need | Choice |
|---|---|
| Hosting | Vercel |
| Database | Postgres (Neon or Supabase) |
| Image uploads | Vercel Blob or Supabase Storage |
| Saving | Server Actions, with `requireAdmin()` in every one |
| Live updates | Cache Components (`'use cache'` + `cacheTag`), revalidated on save |

> Read the bundled docs in `node_modules/next/dist/docs/` before building. This Next.js version (16.4) differs from older tutorials.

### Admin pages
```
/admin                  Dashboard: upcoming classes, new inquiries/requests, quick links
/admin/schedule         Class calendar: add/edit/cancel sessions, see who signed up   (section 5)
/admin/requests         Booking requests and contact inquiries: mark confirmed / declined
/admin/courses          Courses & pricing: name, description, price, length, includes, "Most popular"
/admin/faq              Add/edit/reorder questions
/admin/blog             Write, edit, publish posts
/admin/media            Photo library (alt text required)
/admin/settings         Business name, phone, email, Facebook URL, service area
```

### Build steps
1. Set up the database and move `courses.ts`, `posts.ts`, and the FAQ list into it.
2. Courses & pricing editor (first, so prices can be changed without code).
3. Schedule and requests (together with section 5).
4. FAQ, blog, and settings editors.
5. Media library and uploads.
6. Later: more than one admin account, password reset, and an undo history.

### Safety rules
- Every Server Action checks the session, not just the proxy.
- Validate all input on the server, and sanitize blog text.
- Image uploads: JPEG/PNG/WebP only, max 5 MB.
- Daily database backups.

---

## 5. To do: class calendar / scheduling page

**Goal:** a public page where visitors see upcoming classes and pick when they want to come, or ask for a date for their group.

### Visitor side: `/schedule` (linked from the main nav and the Home page)
- **Calendar view** (month grid, with a simple list on phones) of upcoming open classes: course, date, time, location, price, seats left.
- Click a class → **sign-up form**: name, email, phone, number of people. On submit:
  - the request is saved,
  - the owner gets an email,
  - the visitor gets a confirmation email ("We'll confirm your spot").
- **"Book a private / on-site class"** option for groups: pick a course, 2–3 preferred dates on the calendar, group size, and location. This goes to the owner as a request.
- Full or past classes are greyed out.

### Owner side: `/admin/schedule`
- Add a class session: course, date, start/end time, location (on-site address or the training center), seats, and price (defaults to the course price).
- See each session's sign-ups, confirm or decline requests, cancel or reschedule (emails the people signed up).
- Block off days the owner isn't available, so groups can't request them.

### Data
```
ClassSession   id, courseId, startsAt, endsAt, location, seats, price, status (open/full/cancelled)
Booking        id, sessionId?, name, email, phone, groupSize, preferredDates[], location, message, status (pending/confirmed/declined), createdAt
BlockedDate    date, note
```

### Approach
- **Phase A (no database):** owner emails or calls to confirm. `/schedule` shows sessions from a data file, and sign-ups email the owner through Resend, the same way the contact form does.
- **Phase B (with the admin database):** sessions and bookings live in the database. The owner manages everything in `/admin/schedule`, and seats left update automatically.
- **Phase C (optional):** online payment with Stripe Checkout when signing up, and an "Add to calendar" (.ics) link in confirmation emails.
- Alternative if speed matters more than control: embed Cal.com or Calendly on `/schedule`. It's faster to launch, but less matched to the site's design and harder to tie to course prices and seats.

---

## 6. Build order

| Phase | Work | Depends on |
|---|---|---|
| 1 | Fix `.env`, test the contact email, merge to `main` | New Resend account on helpinghands@gmail.com |
| 2 | Pricing research → real prices on `/pricing` | Competitor sheet filled in |
| 3 | Content gaps: mobile menu, footer, logo, hero photo, About bio | Owner provides assets |
| 4 | Deploy to Vercel | — |
| 5 | `/schedule` page, Phase A (sessions from a file, sign-ups by email) | Phase 1 |
| 6 | Database + move content into it | Phase 4 |
| 7 | Admin: courses & pricing editor | Phase 6 |
| 8 | Admin: schedule + requests; `/schedule` Phase B | Phases 5, 6 |
| 9 | Admin: FAQ, blog, settings, media | Phase 6 |
| 10 | Own domain verified in Resend (send from `hello@<domain>`), SEO, polish | Domain purchase |
| 11 | Optional: online payments, multiple admins | Phase 8 |

## 7. Open questions for the owner
1. Final prices, class lengths, group discounts, and on-site travel fee?
2. Which certifying organization (American Heart Association, Red Cross, other)?
3. Is there a regular training location, or are all classes on-site?
4. Should visitors pay online when booking, or only request a spot?
5. How many seats per class, and how far ahead should the calendar show?
6. Will there be an own domain later (for a professional "from" address)?
7. Who besides the owner needs admin access?
