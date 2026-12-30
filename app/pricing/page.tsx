"use client";

import Link from "next/link";
import PublicShell, { Section } from "@/components/PublicShell";
import { useLang } from "@/lib/i18n";

const included: [string, string][] = [
  ["Unlimited buildings, floors, rooms and seats", "সীমাহীন ভবন, তলা, রুম ও সিট"],
  ["Monthly bills, deadline, late fee and waiver", "মাসিক বিল, শেষ তারিখ, বিলম্ব ফি ও মওকুফ"],
  ["bKash / bank / cash payments with TrxID approval and receipts", "TrxID অনুমোদন ও রসিদসহ bKash / ব্যাংক / নগদ পেমেন্ট"],
  ["WhatsApp reminders from the due list", "বকেয়ার তালিকা থেকে WhatsApp রিমাইন্ডার"],
  ["Resident invite links, resident portal and caretaker view", "বাসিন্দার আমন্ত্রণ লিংক, বাসিন্দা পোর্টাল ও কেয়ারটেকার ভিউ"],
  ["Reports, owner statement, expense ledger and CSV export", "রিপোর্ট, মালিকের বিবরণী, খরচের খাতা ও CSV এক্সপোর্ট"],
  ["Vacancy board and public To-Let feed listings", "খালি সিটের বোর্ড ও প্রকাশ্য টু-লেট বিজ্ঞাপন"],
  ["English and Bangla interface", "ইংরেজি ও বাংলা ইন্টারফেস"],
];

const faqs: [string, string, string, string][] = [
  ["How is the bill calculated?", "বিল কীভাবে হিসাব হয়?",
   "BDT 5 for each active (occupied) seat in the month. 20 seats = BDT 100, 100 seats = BDT 500, 300 seats = BDT 1,500. Vacant seats are not charged.",
   "মাসে প্রতি সক্রিয় (ভাড়া দেওয়া) সিটে ৫ টাকা। ২০ সিট = ১০০ টাকা, ১০০ সিট = ৫০০ টাকা, ৩০০ সিট = ১,৫০০ টাকা। খালি সিটের জন্য চার্জ নেই।"],
  ["What does the free pilot include?", "ফ্রি পাইলটে কী কী আছে?",
   "Everything, for 2 months, on your real buildings. No card and no setup fee. If it does not save you the notebook rounds, you simply stop.",
   "সবকিছুই, ২ মাস, আপনার আসল ভবনেই। কার্ড লাগবে না, সেটআপ ফিও নেই। খাতার ঝামেলা না কমলে বন্ধ করে দিলেই হলো।"],
  ["How do I pay VaraKhata?", "VaraKhata-কে টাকা দেব কীভাবে?",
   "By bKash or bank transfer against the monthly invoice shown in your workspace. Your residents always pay you directly — VaraKhata never holds rent money.",
   "আপনার ওয়ার্কস্পেসে দেখানো মাসিক ইনভয়েস অনুযায়ী bKash বা ব্যাংক ট্রান্সফারে। বাসিন্দারা সবসময় সরাসরি আপনাকেই টাকা দেন — VaraKhata ভাড়ার টাকা ধরে রাখে না।"],
  ["Can I take my data out?", "আমার ডেটা কি বের করে নিতে পারব?",
   "Yes. Residents, bills and payments export to CSV, the full workspace backs up to a file, and owner statements print. Your khata is yours.",
   "হ্যাঁ। বাসিন্দা, বিল ও পেমেন্ট CSV-তে এক্সপোর্ট হয়, পুরো ওয়ার্কস্পেস ফাইলে ব্যাকআপ হয়, মালিকের বিবরণী প্রিন্ট হয়। আপনার খাতা আপনারই।"],
  ["Do residents pay anything?", "বাসিন্দাদের কি টাকা দিতে হয়?",
   "No. The resident portal, bill view and payment submission are free for residents and students.",
   "না। বাসিন্দা পোর্টাল, বিল দেখা ও পেমেন্ট জমা দেওয়া বাসিন্দা ও শিক্ষার্থীদের জন্য ফ্রি।"],
];

export default function PricingPage() {
  const { lang, t } = useLang();
  const bn = lang === "bn";
  return (
    <PublicShell title={t("pricingTitle")} intro={t("pricingNote")}>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="rounded-3xl bg-deep p-7 text-stone">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-mint">{t("freePilot")}</p>
          <p className="mt-3 font-display text-4xl font-semibold">{bn ? "২ মাস ফ্রি" : "2 months free"}</p>
          <p className="mt-3 leading-relaxed text-stone/75">
            {bn
              ? "আসল ভবন, আসল বাসিন্দা দিয়ে শুরু করুন। কার্ড লাগবে না।"
              : "Start on your real buildings with real residents. No card required."}
          </p>
          <Link href="/dashboard" className="mt-6 inline-flex rounded-full bg-mint px-6 py-3 text-sm font-bold text-pine transition hover:bg-white">
            {t("startFreePilot")}
          </Link>
        </div>
        <div className="rounded-3xl border border-line bg-white p-7">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-jade">{bn ? "পাইলটের পর" : "After the pilot"}</p>
          <p className="mt-3 font-display text-4xl font-semibold text-deep">৳5 <span className="text-lg text-muted">/ {bn ? "সিট / মাস" : "seat / month"}</span></p>
          <ul className="mt-4 space-y-1.5 text-sm text-muted">
            <li>20 {bn ? "সিট" : "seats"} → ৳100/{bn ? "মাস" : "month"}</li>
            <li>100 {bn ? "সিট" : "seats"} → ৳500/{bn ? "মাস" : "month"}</li>
            <li>300 {bn ? "সিট" : "seats"} → ৳1,500/{bn ? "মাস" : "month"}</li>
          </ul>
        </div>
      </div>

      <Section heading={t("whatsIncluded")}>
        <ul className="grid gap-3 sm:grid-cols-2">
          {included.map(([en, bnText]) => (
            <li key={en} className="rounded-2xl border border-line bg-white px-4 py-3 text-[15px] text-ink">
              <span aria-hidden="true" className="mr-2 font-bold text-jade">✓</span>
              {bn ? bnText : en}
            </li>
          ))}
        </ul>
      </Section>

      <Section heading={t("faq")}>
        <div className="divide-y divide-line rounded-3xl border border-line bg-white">
          {faqs.map(([qEn, qBn, aEn, aBn]) => (
            <details key={qEn} className="group px-6 py-4">
              <summary className="cursor-pointer list-none font-semibold text-deep marker:hidden">
                {bn ? qBn : qEn}
                <span aria-hidden="true" className="float-right text-jade transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-2.5 text-[15px] leading-relaxed">{bn ? aBn : aEn}</p>
            </details>
          ))}
        </div>
      </Section>
    </PublicShell>
  );
}
