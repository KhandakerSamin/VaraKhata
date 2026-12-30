# VaraKhata — database + real login চালু করা (5 মিনিট)

Code ready. শুধু একটা free database account খুলে connection string বসালেই
real login চালু হবে। তার আগে app demo mode-এ চলতে থাকবে — কিছু ভাঙবে না।

## Step 1 — Neon-এ free database খুলুন (2 মিনিট)

1. https://neon.tech → **Sign up** (GitHub/Google দিয়ে)
2. **Create project** → নাম `varakhata`, region **Singapore (ap-southeast-1)**
3. Project খুললেই **Connection string** দেখাবে। দুইটা লাগবে:
   - **Pooled connection** (host-এ `-pooler` আছে) → এটা `DATABASE_URL`
   - **Direct connection** (`-pooler` ছাড়া) → এটা `DIRECT_URL`
   - Neon dashboard-এ connection string-এর পাশে "Pooled connection"
     toggle আছে — on/off করে দুইটাই copy করুন।

## Step 2 — Vercel-এ env বসান (1 মিনিট)

1. https://vercel.com → **varakhata** project → **Settings** →
   **Environment Variables**
2. এই 4টা যোগ করুন (Production + Preview + Development সব tick):
   - `DATABASE_URL` = pooled string
   - `DIRECT_URL` = direct string
   - `AUTH_SECRET` = যেকোনো লম্বা random লেখা (terminal-এ
     `openssl rand -base64 32` চালালে পাবেন)
   - `AUTH_URL` = `https://varakhata.vercel.app`

## Step 3 — Table বানান + নিজের admin account (2 মিনিট)

নিজের computer-এ project folder-এ:

```bash
cp .env.example .env.local   # DATABASE_URL / DIRECT_URL / AUTH_SECRET বসান
npm install
npm run db:push              # সব table তৈরি হবে
SEED_ADMIN_PHONE=01XXXXXXXXX SEED_ADMIN_PASSWORD=আপনার-password npm run db:seed
```

Seed দিলে তৈরি হবে:
- আপনার **Super Admin** account (উপরের phone + password দিয়ে login)
- Demo broker `01700000000` / `demo1234` + Haji Villa sample building

## Step 4 — Redeploy

Vercel-এ **Deployments → ⋯ → Redeploy**, অথবা Jarvis-কে বললেই deploy
করে দিবে। তারপর check করুন:

```
https://varakhata.vercel.app/api/health
→ {"ok":true,"mode":"live","db":"connected"}
```

`mode: "demo"` দেখালে env বসেনি — Step 2 আবার দেখুন।

## তারপর যা হবে

- `/login` দিয়ে real account: broker signup করলে Broker profile +
  2 মাসের free trial subscription (seat প্রতি ৫ টাকা) auto তৈরি হবে
  (`POST /api/register`)
- Login-এ role থাকবে: `SUPER_ADMIN` / `BROKER` / `TENANT`
- UI page গুলো একে একে local demo data থেকে server data-তে নেওয়া হবে
  (`lib/server/broker.ts` ready আছে) — invite link তখন tenant-এর
  নিজের phone-এও কাজ করবে

## Notes

- টাকা সব জায়গায় whole taka (`Int`) — float rounding নেই
- Bill unique প্রতি tenant + month; seat ↔ tenant one-to-one
- Password bcrypt hash হয়ে থাকে, plain text কখনো না
- `.env.local` কখনো GitHub-এ push করবেন না (gitignore-এ আছে)
