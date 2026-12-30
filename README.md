# VaraKhata

**Live:** https://varakhata.vercel.app

Rent management for brokers and landlords in Bangladesh — buildings, rooms,
seats and monthly rent collection in one calm workspace. English by default,
with a Bangla toggle throughout.

VaraKhata is built for university-area brokers who rent rooms and seats to
students and currently track everything in a notebook: who lives where, who
has paid, who is partly paid, and who still owes. It replaces the
room-to-room collection rounds with a dashboard, reminders and receipts.

## Screenshots

<!-- TODO: add dashboard, tenant portal and To-Let feed screenshots here. -->
| Broker dashboard | Tenant portal | To-Let feed |
| --- | --- | --- |
| _screenshot_ | _screenshot_ | _screenshot_ |

## Features

**Broker workspace** (`/dashboard`)
- Hierarchy: `Building → Floor → Flat (optional) → Room → Seat`, bulk room
  creation by number range, whole-room or seat-wise rent (seat rent
  auto-divided, then editable), rent-increase tool
- Monthly bills, broker-set deadline, configurable late fee with waiver,
  utility included / fixed / meter-per-unit, advance policy (0/1/2 months)
- Payments by bKash (TrxID approval), cash or bank; partial payments;
  printable receipts and bilingual rent agreements
- Due list with one-tap WhatsApp reminders, complaints, announcements
- Tenant invite links with self-filled profiles and broker approval
- Vacancy board, expense ledger, month/year reports, printable owner
  statement, CSV export and full JSON backup/restore
- Onboarding checklist, English/Bangla interface, PWA install + offline page

**Tenant portal** (`/tenant`) — own seat and bill, broker bKash number,
TrxID payment submission, payment history, complaints, leave notice with
advance adjustment.

**Caretaker view** (`/caretaker`) — phone-first due list, call/WhatsApp,
cash-collected marking for broker approval.

**Public To-Let feed** (`/tolet`) — vacant and freeing seats auto-listed,
area/type/gender/budget filters, anyone-can-post with broker moderation,
interested leads pipeline, 48-hour booking holds, seat-alert waitlist with
match hints, roommate matching, verified badges and fake-listing reports.

**Super Admin preview** (`/admin`) — brokers, active seats, per-seat
monthly bill, trial/active/suspended control.

**Public pages** — `/pricing`, `/about`, `/help`, `/privacy`, `/terms`,
plus branded 404/error pages, sitemap and SEO metadata.

**Pricing:** free 2-month pilot, then **BDT 5 per active seat per month**.

## Design system

- Pine `#0C2B26` · Jade `#0B7558` · Mint `#5EE2B0` · Mist `#F4F7F5` ·
  Ink `#101828`
- Fraunces for headings, Inter for interface, Hind Siliguri for Bangla
- Logo: roofline over a V; Vara in pine, Khata in jade (mint on dark)
- Elegant, minimal, professional. No gradients.

## Stack

- Next.js 15 (App Router) + TypeScript + Tailwind CSS
- PWA manifest, service worker, install prompt, offline fallback
- Vitest unit tests for the money rules (`lib/calc.ts`)
- Current data layer: localStorage (`lib/store.tsx`) so the full flow can be
  tested end to end; shapes mirror the planned database models
- Ready for the database phase: `prisma/schema.prisma`, `.env.example`,
  `docs/SETUP.md`

## Getting started

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # unit tests (seat division, bill status, late fee, meter, taka, WhatsApp)
npm run build
npm run start
```

## Roadmap

1. ✅ Landing, dashboard, design system, PWA
2. ✅ Broker app — buildings/rooms/seats, tenants, bills, payments, reports
3. ✅ Tenant portal, caretaker view, invite links, WhatsApp reminders
4. ✅ Public To-Let feed, leads, holds, waitlist, roommate matching
5. ✅ Login preview, settings, backup/export, agreements, public pages
6. **Next: database + real login** — PostgreSQL (Neon/Supabase) + Prisma +
   Auth.js with Super Admin / Broker / Tenant roles, so data works across
   devices and invite links work on tenants' own phones (see `docs/SETUP.md`)
7. Pilot with the first brokers, then per-seat subscription billing
8. Later: payment gateway auto-confirmation, Play Store app via TWA
