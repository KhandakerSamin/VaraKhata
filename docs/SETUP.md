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

## তারপর যা হবে (env বসালেই, আর কোনো code change লাগবে না)

- `/login` দিয়ে real account: manager signup করলে Manager profile +
  2 মাসের free trial subscription (seat প্রতি ৫ টাকা) auto তৈরি হবে
  (`POST /api/register`), তারপর Auth.js দিয়ে real login
- Manager login করলেই dashboard database থেকে load হবে
  (`GET /api/workspace`) — building, room/seat, resident, bill, payment,
  complaint, join request সব server-এ; প্রতিটা change API দিয়ে save হবে
  (`POST /api/mutations`), save fail হলে UI আগের অবস্থায় ফিরে toast দেখাবে
- Building-এর join code (যেমন FAISAL01) database-এ unique থাকবে
  (`Building.joinCode`) — resident যেকোনো phone থেকে code দিয়ে ঢুকে
  খালি seat বেছে তথ্য দিতে পারবে, manager approve করবে; code + নিজের
  phone number দিলে resident নিজের bill দেখতে পারবে, password লাগবে না
  (public API-তে rate limit আছে)
- Login-এ role থাকবে: `SUPER_ADMIN` / `BROKER` (Manager) / `TENANT`
  (Resident — UI-তে এই শব্দগুলো দেখায় না, Manager/Resident-ই দেখায়)

## Schema migration note

`Building.joinCode` (unique), `Building.gender/listingsVerified/
rentIncreaseNote`, `Seat.rentManual`, `Invite.viaBuildingCode` আর
Manager profile field (`bkashNumber`, `bankDetails`, `defaultDeadlineDay`,
`defaultLateFee`) এই phase-এ যোগ হয়েছে। নতুন database হলে
`npm run db:push`-ই যথেষ্ট। আগে থেকে table থাকলে আবার `db:push`
চালান — নতুন column গুলো nullable/default সহ আসবে, পুরনো data
ভাঙবে না; তারপর প্রতিটা building-এর Settings থেকে join code বসিয়ে
দিন (নতুন building-এ code auto তৈরি হয়)।

## এখনো demo/local যা থাকবে

To-Let feed-এর listing/lead/waitlist, announcement, expense, meter
reading, roommate, hold/report — এগুলো এখনো browser-এর local data-তে
চলে (database table হয়নি)। Resident-এর TrxID submit-ও manager session
ছাড়া server-এ যায় না। মূল rent হিসাব (building/resident/bill/payment)
পুরোপুরি database-এ।

## Notes

- টাকা সব জায়গায় whole taka (`Int`) — float rounding নেই
- Bill unique প্রতি tenant + month; seat ↔ tenant one-to-one
- Password bcrypt hash হয়ে থাকে, plain text কখনো না
- `.env.local` কখনো GitHub-এ push করবেন না (gitignore-এ আছে)
