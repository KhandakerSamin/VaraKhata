# VaraKhata — database & login setup (when ready)

Right now VaraKhata runs on localStorage so the broker flow can be tested.
`prisma/schema.prisma` already models the real database. When Sir says go,
these are the steps — about 30 minutes, all free tiers.

## 1. Create the database (pick one)

**Neon (recommended — simple, generous free tier)**
1. Sign up at neon.tech, create a project named `varakhata` (region: Singapore).
2. Copy the **pooled** connection string → `DATABASE_URL`.
3. Copy the **direct** connection string → `DIRECT_URL`.

**Supabase (alternative)**
1. Sign up at supabase.com, create project `varakhata` (region: Singapore).
2. Project Settings → Database → connection strings:
   pooled (port 6543) → `DATABASE_URL`, direct (port 5432) → `DIRECT_URL`.

## 2. Environment variables

```bash
cp .env.example .env.local
# fill in DATABASE_URL, DIRECT_URL, and AUTH_SECRET (openssl rand -base64 32)
```

On Vercel: Project → Settings → Environment Variables — add the same keys
(`AUTH_URL=https://varakhata.vercel.app` in production).

## 3. Install Prisma + Auth.js

```bash
npm install @prisma/client @auth/prisma-adapter next-auth@beta
npm install -D prisma
npx prisma migrate dev --name init
npx prisma generate
```

The schema already includes the Auth.js tables (`Account`, `Session`,
`VerificationToken`) and roles: `SUPER_ADMIN`, `BROKER`, `TENANT`.

## 4. Auth.js wiring (next coding phase)

- `auth.ts` at project root: Prisma adapter + providers
  (phone/email link first; Google optional via `AUTH_GOOGLE_ID/SECRET`).
- `middleware.ts`: protect `/dashboard/*` (BROKER), `/admin/*`
  (SUPER_ADMIN); `/join/[code]` stays public.
- On first broker sign-in, create `Broker` + `Subscription`
  (status `TRIAL`, `pricePerSeat = 5`).
- Sir's own account gets `role = SUPER_ADMIN` (one SQL update or seed).

## 5. Move the data layer

`lib/store.tsx` shapes already mirror the Prisma models
(Building → Floor → Room → Seat, Tenant, Bill, Payment, Complaint,
Invite, Broker/Subscription). The migration phase replaces localStorage
reads/writes with server actions / route handlers per broker, keeping the
same UI. Invite codes move from local state to the `Invite` table, so a
`/join/[code]` link works on the tenant's own phone.

## Notes

- Money is whole taka (`Int`) everywhere — no float rounding.
- Bill uniqueness is enforced per tenant per month.
- Seat ↔ tenant is one-to-one; leaving sets `Tenant.status = LEFT` and
  frees the seat (advance adjusts the final month).
- WhatsApp reminders stay wa.me links (free) until revenue justifies the
  WhatsApp Business API.
