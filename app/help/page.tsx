"use client";

import PublicShell, { Section } from "@/components/PublicShell";
import { useLang } from "@/lib/i18n";

const brokerSteps: [string, string][] = [
  ["Add your building — floors, then rooms by number range (for example 101–110). Choose whole-room or seat-wise rent; seat rent divides automatically and stays editable.",
   "ভবন যোগ করুন — তলা, তারপর নম্বরের রেঞ্জ দিয়ে রুম (যেমন 101–110)। পুরো রুম বা সিট হিসেবে ভাড়া বেছে নিন; সিট ভাড়া নিজে নিজে ভাগ হবে, পরে বদলানোও যাবে।"],
  ["Set advance months, utility (included, fixed or meter), deadline day, late fee and your bKash number in building settings.",
   "ভবনের সেটিংসে অগ্রিম মাস, ইউটিলিটি (সহ, নির্দিষ্ট বা মিটার), শেষ তারিখ, বিলম্ব ফি ও আপনার bKash নম্বর বসান।"],
  ["Invite residents: generate an invite link for a vacant seat and send it on WhatsApp. The resident fills their own profile; you approve.",
   "বাসিন্দা আমন্ত্রণ জানান: খালি সিটের জন্য লিংক তৈরি করে WhatsApp-এ পাঠান। বাসিন্দা নিজে প্রোফাইল পূরণ করবেন; আপনি অনুমোদন করবেন।"],
  ["Generate the month's bills, then watch Collections. Approve TrxID payments in one tap; send WhatsApp reminders to everyone still due.",
   "মাসের বিল তৈরি করুন, তারপর Collections দেখুন। TrxID পেমেন্ট এক ট্যাপে অনুমোদন করুন; যাদের বাকি আছে তাদের WhatsApp-এ মনে করিয়ে দিন।"],
  ["Print the owner statement from Reports, record building expenses, and export CSV or a full backup from Settings whenever you like.",
   "Reports থেকে মালিকের বিবরণী প্রিন্ট করুন, ভবনের খরচ লিখুন, আর যখন খুশি Settings থেকে CSV বা পুরো ব্যাকআপ নামিয়ে নিন।"],
];

const tenantSteps: [string, string][] = [
  ["Open the invite link your manager sent and fill in your name, phone, and your father's name and phone. The manager approves and your seat is confirmed.",
   "ব্যবস্থাপকের পাঠানো আমন্ত্রণ লিংক খুলে আপনার নাম, ফোন, পিতার নাম ও ফোন পূরণ করুন। ব্যবস্থাপক অনুমোদন করলেই আপনার সিট নিশ্চিত।"],
  ["See your bill in the resident portal: rent, utility, deadline and how much is due.",
   "বাসিন্দা পোর্টালে আপনার বিল দেখুন: ভাড়া, ইউটিলিটি, শেষ তারিখ ও কত বাকি।"],
  ["Pay by bKash Send Money to the manager's number shown in the portal, then submit the amount and TrxID. Keep the receipt after approval.",
   "পোর্টালে দেখানো ব্যবস্থাপকের নম্বরে bKash Send Money করে পরিমাণ ও TrxID জমা দিন। অনুমোদনের পর রসিদটি রেখে দিন।"],
  ["Raise a problem (water, electricity, cleaning) from the portal instead of calling. Give leave notice at the start of your final month so advance adjusts properly.",
   "ফোন না করে পোর্টাল থেকেই সমস্যা (পানি, বিদ্যুৎ, পরিষ্কার) জানান। শেষ মাসের শুরুতে ছাড়ার নোটিশ দিন, যাতে অগ্রিম ঠিকমতো সমন্বয় হয়।"],
];

export default function HelpPage() {
  const { lang, t } = useLang();
  const bn = lang === "bn";
  const list = (steps: [string, string][]) => (
    <ol className="space-y-4">
      {steps.map(([en, bnText], i) => (
        <li key={en} className="flex gap-4 rounded-2xl border border-line bg-white p-5">
          <span aria-hidden="true" className="font-display text-xl font-semibold text-jade">{i + 1}</span>
          <span className="text-[15px] leading-relaxed text-ink">{bn ? bnText : en}</span>
        </li>
      ))}
    </ol>
  );
  return (
    <PublicShell title={t("helpTitle")}>
      <Section heading={t("brokerGuide")}>{list(brokerSteps)}</Section>
      <Section heading={t("tenantGuide")}>{list(tenantSteps)}</Section>
      <Section heading={t("contactUs")}>
        <p>{bn
          ? "সাহায্য লাগলে WhatsApp-এ বার্তা পাঠান — আমরা সাধারণত এক কর্মদিবসের মধ্যে উত্তর দিই।"
          : "Message us on WhatsApp for help — we usually reply within one working day."}</p>
        <p>
          {/* Placeholder number — replaced with the support line at launch. */}
          <a
            href="https://wa.me/8801000000000?text=Assalamu%20alaikum%2C%20I%20need%20help%20with%20VaraKhata."
            target="_blank"
            rel="noreferrer"
            className="inline-flex rounded-full bg-jade px-6 py-3 text-sm font-bold text-white transition hover:bg-pine"
          >
            WhatsApp
          </a>
        </p>
      </Section>
    </PublicShell>
  );
}
