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
- To-Let feed-ও database থেকে আসবে (`GET /api/public/feed`): খালি/
  ছাড়তে-থাকা seat + published listing। যে কেউ listing post করতে পারবে
  (pending থাকবে, manager approve করলে published), Interested দিলে
  lead তৈরি হবে সংশ্লিষ্ট manager-এর pipeline-এ, seat alert/waitlist,
  roommate profile, fake listing report আর 48 ঘণ্টার booking hold —
  সব server-এ (`POST /api/public/actions`, rate limit সহ)
- Announcement, expense, meter reading, rent increase — manager
  dashboard থেকে যা-ই বদলাবেন, database-এ save হবে; announcement
  resident-রা building code page-এ দেখতে পাবে
- Resident building code + নিজের phone দিয়ে bKash TrxID পাঠাতে পারবে
  (`POST /api/public/trxid`) — pending payment হয়ে manager-এর কাছে
  যাবে, manager approve করলেই paid। একইভাবে complaint-ও পাঠানো যাবে
  (`POST /api/public/complaint`)
- Super Admin page (`/admin`) আসল manager list দেখাবে database থেকে —
  building/resident/seat সংখ্যা, subscription, মাসিক bill; সেখান থেকে
  manager activate/suspend করা যাবে (শুধু SUPER_ADMIN login-এ)

## Schema migration note

আগের phase-এ যোগ হয়েছে `Building.joinCode` (unique),
`Building.gender/listingsVerified/rentIncreaseNote`, `Seat.rentManual`,
`Invite.viaBuildingCode` আর Manager profile field (`bkashNumber`,
`bankDetails`, `defaultDeadlineDay`, `defaultLateFee`)। এই phase-এ
যোগ হয়েছে নতুন table: `Listing`, `Lead`, `WaitlistEntry`,
`Announcement`, `Expense`, `MeterReading`, `RoommateProfile`,
`ListingReport`, `BookingHold`, `HiddenFeedItem`। নতুন database হলে
`npm run db:push`-ই যথেষ্ট। আগে থেকে table থাকলে আবার `db:push`
চালান — নতুন table/column nullable/default সহ আসবে, পুরনো data
ভাঙবে না; তারপর প্রতিটা building-এর Settings থেকে join code বসিয়ে
দিন (নতুন building-এ code auto তৈরি হয়)। Seed আবার চালালে sample
listing/roommate/announcement/expense-ও তৈরি হবে (আগে থাকলে duplicate
হবে না)।

## এখনো demo/local যা থাকবে

Database চালু হলে প্রায় সবই server-এ: rent হিসাব, To-Let feed,
lead/waitlist, announcement, expense, meter, roommate, hold/report,
resident TrxID/complaint, Super Admin। শুধু এই কয়টা browser-local
থাকবে: onboarding checklist dismiss, backup import/restore (Settings-এর
JSON file), আর caretaker view (manager-এর data-ই দেখায়, আলাদা
caretaker login এখনো নেই)। Database না বসালে পুরো app আগের মতোই
demo/local mode-এ চলবে — কিছু ভাঙবে না।

## Notes

- টাকা সব জায়গায় whole taka (`Int`) — float rounding নেই
- Bill unique প্রতি tenant + month; seat ↔ tenant one-to-one
- Password bcrypt hash হয়ে থাকে, plain text কখনো না
- `.env.local` কখনো GitHub-এ push করবেন না (gitignore-এ আছে)

## Web push notification চালু করা (free, 2 মিনিট)

Bill তৈরি, ভাড়া বাকি, ঘোষণা, নতুন বাসিন্দার আবেদন, পেমেন্ট approve —
এগুলো ফোনে notification হিসেবে যাবে। কোনো paid service লাগবে না,
browser-এর নিজের push (VAPID) — SMS/WhatsApp API-এর খরচ নেই।

1. নিজের computer-এ project folder-এ key বানান (একবারই):
   ```bash
   npm run push:keys
   ```
   Public Key আর Private Key দেখাবে।
2. Vercel → **Settings → Environment Variables**-এ যোগ করুন:
   - `VAPID_PUBLIC_KEY` = public key
   - `VAPID_PRIVATE_KEY` = private key (কারো সাথে share করবেন না)
   - `VAPID_SUBJECT` = `mailto:আপনার-email`
   - `CRON_SECRET` = যেকোনো লম্বা random লেখা (optional, due-reminder
     cron-টা protect করে)
3. Database-এ নতুন `PushSubscription` table আসবে — `npm run db:push`
   আবার চালান (পুরনো data ভাঙবে না)।
4. Redeploy করুন। তারপর:
   - **Manager**: Dashboard → Settings → Notifications → চালু করুন
   - **Resident**: building code page-এ নিজের মোবাইল নম্বর দিলে
     "নোটিফিকেশন চালু করুন" button আসবে (login লাগবে না)
   - Permission শুধু button চাপলেই চাইবে, নিজে নিজে না।
5. Due reminder দুইভাবে যায়: manager Dashboard থেকে
   **"বাকির reminder পাঠান"** চাপলে, আর auto — deadline-এর ২ দিন আগে,
   ১ দিন আগে ও deadline-এর দিন সকাল ৯টায় (Vercel cron, `vercel.json`)।

Notes:
- Key না বসালে notification চুপচাপ বন্ধ থাকবে — app-এর বাকি সব
  আগের মতোই চলবে, কিছু ভাঙবে না। Demo mode-এ opt-in ফোনেই সেভ থাকে।
- **iPhone**: আগে Home Screen-এ app যোগ করতে হবে (Share → Add to
  Home Screen), তারপর সেখান থেকে খুলে notification চালু করতে হবে।
  Android Chrome-এ সরাসরি চলবে।
- কেউ notification বন্ধ করে দিলে বা phone বদলালে পুরনো subscription
  নিজে নিজেই মুছে যায়।
