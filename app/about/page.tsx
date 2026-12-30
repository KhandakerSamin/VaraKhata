"use client";

import Link from "next/link";
import PublicShell, { Section } from "@/components/PublicShell";
import { useLang } from "@/lib/i18n";

export default function AboutPage() {
  const { lang, t } = useLang();
  const bn = lang === "bn";
  return (
    <PublicShell
      title={t("aboutTitle")}
      intro={bn
        ? "বিশ্ববিদ্যালয় এলাকায় হাজার হাজার শিক্ষার্থী সিট আর রুম ভাড়া নিয়ে থাকে। সেই ভাড়ার হিসাব আজও বেশিরভাগ ক্ষেত্রে একটা খাতায় থাকে — VaraKhata সেই খাতাটাই ফোনে এনে দিয়েছে।"
        : "Around every university in Bangladesh, thousands of students rent rooms and seats. The record of that rent still lives in a paper notebook. VaraKhata brings that notebook to the phone."}
    >
      <Section heading={bn ? "সমস্যাটা যেখান থেকে শুরু" : "Where the problem starts"}>
        <p>{bn
          ? "একটা ছয়তলা ভবনে প্রায় একশ বাসিন্দা। মাসের প্রথম দিকে ব্যবস্থাপককে রুমে রুমে ঘুরে ভাড়া তুলতে হয়, খাতায় রুম নম্বর, নাম আর টাকার অঙ্ক লিখতে হয়, আংশিক পেমেন্টের পেছনে আবার ঘুরতে হয়। দুই-তিন রাউন্ডে সবার কাছ থেকে ভাড়া ওঠে — সময় যায়, ভুল হয়, বিতর্ক হয়।"
          : "A six-storey building holds about a hundred residents. In the first days of the month the manager walks room to room collecting rent, writing room number, name and amount in a notebook, then chasing partial payments again. Two or three rounds to collect from everyone — time lost, mistakes made, disputes started."}</p>
      </Section>
      <Section heading={bn ? "VaraKhata যা করে" : "What VaraKhata does"}>
        <p>{bn
          ? "ভবন, তলা, রুম আর সিট একবার সাজিয়ে নিলেই প্রতি মাসের বিল নিজে নিজে তৈরি হয়। বাসিন্দা bKash-এ টাকা পাঠিয়ে TrxID জমা দেন, ব্যবস্থাপক এক ট্যাপে অনুমোদন করেন, রসিদ তৈরি হয়ে যায়। কে দিয়েছেন, কে আংশিক দিয়েছেন, কার বাকি — এক পর্দায়। সিট খালি হলে তা টু-লেট ফিডে উঠে যায়, নতুন শিক্ষার্থী সহজে খুঁজে পায়।"
          : "Set up buildings, floors, rooms and seats once, and monthly bills generate themselves. Residents pay by bKash and submit the TrxID, the manager approves in one tap, and the receipt is ready. Who paid, who partly paid, who is due — one screen. When a seat frees up it appears on the To-Let feed, where new students actually search."}</p>
      </Section>
      <Section heading={bn ? "কার জন্য" : "Who it is for"}>
        <p>{bn
          ? "বিশ্ববিদ্যালয় এলাকার ব্যবস্থাপক ও বাড়িওয়ালাদের জন্য — যারা রুম বা সিট হিসেবে ভাড়া দেন। আর শিক্ষার্থীদের জন্য, যারা প্রতি সেমিস্টারে থাকার জায়গা খোঁজেন। ইংরেজি ও বাংলা — দুই ভাষাতেই ব্যবহার করা যায়।"
          : "Property managers and landlords around universities who rent by the room or by the seat — and the students who search for a place every semester. The interface works in English and Bangla."}</p>
        <p>
          <Link href="/pricing" className="font-semibold text-jade hover:text-pine">
            {t("pricing")} →
          </Link>
        </p>
      </Section>
    </PublicShell>
  );
}
