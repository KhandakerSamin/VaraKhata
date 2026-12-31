# VaraKhata (ভাড়া খাতা)

**Live:** https://varakhata.vercel.app

Rent management for property managers and landlords in Bangladesh —
buildings, floors, rooms, seats and monthly rent collection in one calm
workspace. English by default, with a Bangla toggle throughout.

VaraKhata is built for university-area **Managers** (ব্যবস্থাপক) who rent
rooms and seats to students and currently track everything in a notebook:
who lives where, who has paid, who is partly paid, and who still owes.
**Residents** (বাসিন্দা) never create an account or log in — each building
has a simple code (for example `FAISAL01`); a resident types the code on
the homepage, chooses their room/seat, fills their own information, and
the manager approves. Code + their own phone number shows their bill.

> Terminology note: the UI always says **Manager / Resident**
> (ব্যবস্থাপক / বাসিন্দা). Internal code, routes and database role values
> still use the older `broker` / `tenant` identifiers — they are never
> shown to users.

## Features

**Manager workspace** (`/dashboard`, login required in live mode)
- Hierarchy: `Building → Floor → Flat (optional) → Room → Seat`, bulk room
  creation by number range, whole-room or seat-wise rent (seat rent
  auto-divided, then editable), rent-increase tool
- Per-building **join code** (manager name + serial, e.g. `FAISAL01`,
  `FAISAL02`), editable with uniqueness checks; copy / WhatsApp-share
  from the dashboard
- Monthly bills, manager-set deadline, configurable late fee with waiver,
  utility included / fixed / meter-per-unit, advance policy (0/1/2 months)
- Payments by bKash (resident submits TrxID, manager approves in one tap),
  cash or bank; partial payments; printable receipts and bilingual
  rental agreements
- Due list with one-tap WhatsApp reminders, complaints, announcements
- Resident join requests (building code + invite links) with approval
- Vacancy board, expense ledger, month/year reports, printable owner
  statement, CSV export and full JSON backup/restore
- **Pilot Kit** (`/dashboard/pilot`): printable A4 building poster with
  big code + QR, manager quick-start checklist, copy-ready WhatsApp
  templates (Bangla + English)
- Onboarding checklist, English/Bangla interface, PWA install + offline

**Resident entry** (no login, ever)
- Homepage building-code entry → `/building/[code]`: new residents pick
  floor → room → vacant seat and submit their profile for approval;
  returning residents enter code + phone to see their bill, submit a
  bKash TrxID, read announcements and raise complaints
- `/tenant` portal view and `/join/[code]` invite links also work

**Caretaker view** (`/caretaker`) — phone-first due list, call/WhatsApp,
cash-collected marking for manager approval.

**Public To-Let feed** (`/tolet`) — vacant and freeing seats auto-listed,
area/type/gender/budget filters, anyone-can-post with manager moderation,
interested leads pipeline, 48-hour booking holds, seat-alert waitlist with
match hints, roommate matching, verified badges and fake-listing reports.

**Super Admin** (`/admin`) — managers, building/seat/resident counts,
per-seat monthly bill, trial/active/suspended control. In live mode this
reads real accounts from the database; in demo mode it shows samples.

**Push notifications** (free VAPID web push, no paid service) — bill
generated, due reminders (2 days / 1 day / deadline day, daily cron),
announcements, join requests to the manager, payment-approved to the
resident. Permission is only requested on tap; without VAPID keys it is a
silent no-op.

**Public pages** — `/pricing`, `/about`, `/help`, `/privacy`, `/terms`,
plus branded 404/error pages, sitemap and SEO metadata.

**Pricing:** free 2-month pilot, then **BDT 5 per active seat per month**
(vacant seats are not charged).

## Design system

- Pine `#0C2B26` · Jade `#0B7558` · Mint `#5EE2B0` · Mist `#F4F7F5` ·
  Ink `#101828`
- Fraunces for headings, Inter for interface, Hind Siliguri for Bangla
- Logo: roofline over a V; Vara in pine, Khata in jade (mint on dark)
- One component library (`vk-*` classes in `app/globals.css` + tokens in
  `tailwind.config.ts`): cards, buttons, inputs, pills, tables, empty
  states. Micro-interactions throughout — skeleton loading, sliding tab
  pills, animated counting numbers, button-to-progress, hold-to-confirm
  for destructive actions; all respect `prefers-reduced-motion`.
- Elegant, minimal, professional. No gradients.

## Stack and data modes

- Next.js 15 (App Router) + TypeScript + Tailwind CSS
- PostgreSQL + Prisma, Auth.js v5 (credentials: phone/email + password)
- PWA manifest, service worker, install prompt, offline fallback
- Vitest unit tests (money rules, API shape mapping, push payloads)

The app runs in two modes, switched purely by environment variables:

- **Demo mode** (no `DATABASE_URL`): everything runs on localStorage with
  seeded sample data ("Haji Villa, Dattapara", code `FAISAL01`), so the
  full flow can be tried end to end in one browser. `/api/health`
  returns `{"ok":true,"mode":"demo"}`.
- **Live mode** (`DATABASE_URL` + `DIRECT_URL` + `AUTH_SECRET` +
  `AUTH_URL` set, then `db:push` + seed + redeploy): real manager login,
  dashboard and public flows read/write PostgreSQL through the API
  (`/api/workspace`, `/api/mutations`, `/api/public/*`), building codes
  are unique in the database, and residents can join from their own
  phones. No code change is needed to switch. Full Bangla step-by-step:
  [`docs/SETUP.md`](docs/SETUP.md).

Still local-only even in live mode: onboarding-checklist dismissals, JSON
backup import, and the caretaker view's own login. Push notifications
additionally need `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` /
`VAPID_SUBJECT` (generate with `npm run push:keys`).

## Getting started

```bash
npm install
npm run dev     # http://localhost:3000 (demo mode)
npm run lint    # ESLint 9 flat config (next/core-web-vitals + typescript)
npm test        # Vitest unit tests
npx tsc --noEmit
npm run build   # prisma generate && next build
npm run start
```

Database activation (free Neon account, ~5 minutes) is documented in
[`docs/SETUP.md`](docs/SETUP.md). CI (`.github/workflows/ci.yml`) runs
lint, tests and build on push/PR.

## Roadmap

1. ✅ Landing, dashboard, design system, PWA
2. ✅ Manager app — buildings/rooms/seats, residents, bills, payments,
   reports
3. ✅ Building-code resident entry (no resident login), caretaker view,
   WhatsApp reminders, Pilot Kit poster
4. ✅ Public To-Let feed, leads, holds, waitlist, roommate matching
5. ✅ Public pages, settings, backup/export, agreements
6. ✅ Database + real login wiring, full API coverage, web push —
   activation-ready (see `docs/SETUP.md`)
7. **Next: activate the database** (Neon + env vars), then pilot with the
   first managers
8. Later: per-seat subscription billing, payment-gateway
   auto-confirmation, Play Store app via TWA
