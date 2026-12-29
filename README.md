# VaraKhata

Rent management for brokers and landlords in Bangladesh — buildings, rooms,
seats and monthly rent collection in one calm workspace.

VaraKhata is built for university-area brokers who rent rooms and seats to
students and currently track everything in a notebook: who lives where, who
has paid, who is partly paid, and who still owes. It replaces the
room-to-room collection rounds with a dashboard, reminders and receipts.

## Product shape

- **Super Admin** manages broker accounts, pilot periods and subscriptions.
- **Broker** manages buildings and collections:
  `Building → Floor → Flat (optional) → Room → Seat`
- Rooms can be rented **whole-room** or **seat-wise** (seat rent auto-divided
  from room rent, then editable).
- **Tenant** joins by invite link, completes their own profile, sees their
  bill, pays by bKash QR / bank transfer, submits the TrxID for one-tap broker
  approval, and receives a receipt.
- Monthly bills, broker-set deadline window, configurable late fee with
  waiver, utility included or separate, advance policy (0/1/2 months), leave
  notice with final-month advance adjustment, complaints, due list and
  WhatsApp reminders.
- Pricing: **BDT 5 per active seat per month** after a free pilot.
- English UI by default, with a Bangla toggle planned.
- The public To-Let feed / portal is a later, separate phase. Management
  comes first.

## Design system

- Deep Green `#0E2A28` · Brass `#C6A15B` · Stone `#F8F7F4` ·
  Ink `#101828` · Mist `#E9EFEA`
- Fraunces for headings, Inter for interface, Hind Siliguri for Bangla
- Logo: V + roofline mark, brass on deep green
- Elegant, minimal, professional. No gradients.

## Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS
- PWA-ready manifest and icon
- Planned: PostgreSQL (Neon/Supabase), Prisma, auth with role-based access

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000 for the landing page and
http://localhost:3000/dashboard for the broker dashboard shell.

```bash
npm run build
npm run start
```

## Roadmap

1. **Scaffold** — landing page, dashboard shell, design system, PWA manifest
2. **Core data** — auth, roles, database models
   (broker → building → floor → flat → room → seat → tenant)
3. **Building setup** — bulk room creation, rent modes, utility and
   advance policy settings
4. **Tenant onboarding** — invite links and self-filled profiles
5. **Monthly cycle** — bill generation, deadline and late fee, bKash TrxID
   approval, receipts, due dashboard
6. **Operations** — WhatsApp reminders, complaints, leave notice and
   vacancy handling, reports and Excel export
7. **Pilot** — live with the first brokers, then per-seat subscription
8. **Later** — public To-Let feed, payment gateway, Play Store app via TWA
