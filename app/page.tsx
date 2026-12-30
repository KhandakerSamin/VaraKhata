"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import Logo from "@/components/Logo";
import BuildingCodeEntry from "@/components/BuildingCodeEntry";
import { LangToggle, useLang } from "@/lib/i18n";

const InstallPrompt = dynamic(() => import("@/components/InstallPrompt"), { ssr: false });

function useCountUp(target: number, duration = 900) {
  const [value, setValue] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(target);
      return;
    }
    let raf = 0;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const p = Math.min((now - start) / duration, 1);
          setValue(Math.round(target * (1 - Math.pow(1 - p, 3))));
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [target, duration]);
  return { ref, value };
}

function AnimatedTaka({ amount }: { amount: number }) {
  const { ref, value } = useCountUp(amount);
  return <span ref={ref}>৳{value.toLocaleString("en-IN")}</span>;
}

const managerFeatures = [
  ["Buildings, rooms, seats", "Floors, optional flats, rooms by sequence, whole-room or seat-wise rent — set up once, exactly how you already run the building."],
  ["Monthly bills, automatically", "Every occupied seat gets a bill on the first, with your deadline, utility setting and late fee applied your way."],
  ["Paid, due, overdue — at a glance", "One calm dashboard: who paid, who part-paid, who is still due — building by building, floor by floor."],
  ["bKash payments, approved in a tap", "Residents pay to your bKash or bank and submit the TrxID. You approve once; receipt and ledger update together."],
  ["Reminders without the rounds", "No more room-to-room collection trips. WhatsApp reminders go straight from the due list."],
  ["Reports owners understand", "Month collection, printable owner statement with expenses and net, CSV export whenever you need your data out."],
];
const residentFeatures = [
  ["No login, ever", "Your manager gives you one building code — like FAISAL01. Type it here and you are in. No account, no password."],
  ["Choose your own seat", "See your building floor by floor, pick a vacant seat, fill your information once. The manager approves."],
  ["Your bill, clearly", "Rent, utility, deadline and what is due — with the manager's bKash number one tap away."],
  ["Problems, without phone calls", "Water, electricity, cleaning — raise it from your phone and the manager sees a tidy list."],
];

export default function Home() {
  const { lang, t } = useLang();
  const bn = lang === "bn";
  const [audience, setAudience] = useState<"manager" | "resident">("manager");
  const [seats, setSeats] = useState(100);
  const [displayPrice, setDisplayPrice] = useState(500);
  const priceRef = useRef(500);

  useEffect(() => {
    const target = seats * 5;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      priceRef.current = target;
      setDisplayPrice(target);
      return;
    }
    let raf = 0;
    const from = priceRef.current;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - start) / 450, 1);
      const v = Math.round(from + (target - from) * (1 - Math.pow(1 - p, 3)));
      priceRef.current = v;
      setDisplayPrice(v);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [seats]);

  const features = audience === "manager" ? managerFeatures : residentFeatures;

  return (
    <main id="main" className="min-h-screen text-ink">
      <header className="sticky top-0 z-40 border-b border-line/70 bg-[#F4F7F5]/85 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-3.5 sm:px-8">
          <Logo />
          <nav className="hidden items-center gap-7 text-sm font-medium text-muted lg:flex">
            <a href="#code" className="transition hover:text-pine">{bn ? "বিল্ডিং কোড" : "Building code"}</a>
            <a href="#features" className="transition hover:text-pine">{t("features")}</a>
            <Link href="/tolet" className="transition hover:text-pine">{t("tolet")}</Link>
            <Link href="/pricing" className="transition hover:text-pine">{t("pricing")}</Link>
            <Link href="/help" className="transition hover:text-pine">{t("help")}</Link>
          </nav>
          <div className="flex items-center gap-3">
            <LangToggle />
            <Link href="/login" className="hidden text-sm font-semibold text-pine transition hover:text-jade sm:block">
              {bn ? "ব্যবস্থাপক লগইন" : "Manager login"}
            </Link>
            <Link href="/dashboard" className="vk-btn bg-pine px-5 py-2.5 text-sm font-semibold text-white">
              {t("openDashboard")}
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto w-full max-w-6xl px-5 pb-14 pt-12 sm:px-8 sm:pt-20">
        <div className="grid items-start gap-12 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="vk-fade-up">
            <p className="inline-flex items-center gap-2 rounded-full border border-jade/25 bg-mist px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-jade">
              <span className="h-1.5 w-1.5 rounded-full bg-jade" />
              {bn ? "বাংলাদেশের বাসা ব্যবস্থাপকদের জন্য" : "For property managers in Bangladesh"}
            </p>
            <h1 className="mt-6 font-display text-5xl font-semibold leading-[1.04] tracking-[-0.02em] text-pine sm:text-6xl">
              {bn ? <>ভাড়ার খাতা,<br />এখন ফোনেই।</> : <>The rent ledger,<br />kept properly.</>}
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
              {bn
                ? "খাতা আর রুমে রুমে ঘোরাঘুরি শেষ। বিল্ডিং, রুম, সিট আর মাসের ভাড়া তোলা — সব এক শান্ত জায়গায়। বাসিন্দারা লগইন ছাড়াই বিল্ডিং কোড দিয়ে ঢোকেন।"
                : "VaraKhata replaces the notebook and the room-to-room rounds. Buildings, rooms, seats and monthly collections in one calm workspace — and residents enter with a simple building code, never a login."}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/dashboard" className="vk-btn bg-pine px-7 py-3.5 text-sm font-semibold text-white">
                {bn ? "ড্যাশবোর্ড দেখুন" : "See the dashboard"}
              </Link>
              <a href="#code" className="vk-btn border border-line bg-white px-7 py-3.5 text-sm font-semibold text-pine">
                {bn ? "আমি বাসিন্দা — কোড আছে" : "I am a resident — I have a code"}
              </a>
            </div>
            <p className="mt-5 text-sm text-muted">
              {bn ? "প্রথম বিল্ডিংয়ের জন্য ফ্রি পাইলট। কার্ড লাগবে না।" : "Free pilot for your first buildings. No card, no setup fee."}
            </p>

            <div id="code" className="mt-9 scroll-mt-28">
              <BuildingCodeEntry />
            </div>
          </div>

          {/* Ledger preview */}
          <div className="vk-card vk-fade-up p-6 sm:p-7" style={{ animationDelay: "120ms" }}>
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-display text-2xl font-semibold text-pine">January 2027</h2>
                <p className="mt-1 text-sm text-muted">Deadline 12 Jan · 85 of 100 collected</p>
              </div>
              <span className="rounded-full bg-mist px-3 py-1 text-xs font-bold tracking-widest text-pine">FAISAL01</span>
            </div>
            <div className="mt-5 h-2 overflow-hidden rounded-full bg-stone">
              <div className="h-full w-[85%] rounded-full bg-jade transition-all duration-1000" />
            </div>
            <div className="mt-5 grid grid-cols-3 gap-3">
              <div className="rounded-2xl bg-stone p-4">
                <p className="text-xs text-muted">Collected</p>
                <p className="mt-1 text-lg font-bold tracking-tight text-pine"><AnimatedTaka amount={255000} /></p>
              </div>
              <div className="rounded-2xl bg-stone p-4">
                <p className="text-xs text-muted">Still due</p>
                <p className="mt-1 text-lg font-bold tracking-tight text-pine">15</p>
              </div>
              <div className="rounded-2xl bg-stone p-4">
                <p className="text-xs text-muted">Vacant seats</p>
                <p className="mt-1 text-lg font-bold tracking-tight text-pine">4</p>
              </div>
            </div>
            <div className="mt-5 space-y-2.5 text-sm">
              {[
                ["Room 301 · Rakib", "Paid", "bg-mist text-pine"],
                ["Room 302 · Sakib", "Due ৳1,500", "bg-[#F7ECD2] text-[#7A5A12]"],
                ["Room 401 · Tanvir", "Overdue", "bg-[#FBE9E7] text-[#93302A]"],
                ["Room 402 · Hasan", "Paid", "bg-mist text-pine"],
              ].map(([label, status, pill]) => (
                <div key={label} className="vk-row flex items-center justify-between rounded-xl border border-line px-4 py-3">
                  <span className="font-medium">{label}</span>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${pill}`}>{status}</span>
                </div>
              ))}
            </div>
            <p className="mt-5 rounded-2xl bg-pine px-4 py-3.5 text-sm leading-relaxed text-white/85">
              {bn
                ? "বাসিন্দাদের শুধু বলুন: “varakhata.vercel.app-এ গিয়ে FAISAL01 কোডটা লিখো।” ব্যস।"
                : "Just tell residents: “Go to varakhata.vercel.app and enter FAISAL01.” That is all."}
            </p>
          </div>
        </div>
      </section>

      {/* Features with sliding audience tabs */}
      <section id="features" className="border-y border-line bg-white/70">
        <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-jade">
                {bn ? "কী কী পাবেন" : "What it does"}
              </p>
              <h2 className="mt-4 max-w-2xl font-display text-4xl font-semibold tracking-[-0.02em] text-pine">
                {bn ? "খাতা যা করতো, খাতা ছাড়াই।" : "Everything the notebook did, without the notebook."}
              </h2>
            </div>
            <div className="relative flex rounded-full border border-line bg-stone p-1">
              <span aria-hidden className="absolute inset-y-1 w-[calc(50%-4px)] rounded-full bg-pine transition-transform duration-300 ease-out"
                style={{ transform: audience === "resident" ? "translateX(calc(100% + 4px))" : "translateX(4px)" }} />
              {(["manager", "resident"] as const).map((a) => (
                <button key={a} type="button" onClick={() => setAudience(a)}
                  className={`relative z-10 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors duration-300 ${audience === a ? "text-white" : "text-muted hover:text-pine"}`}>
                  {a === "manager" ? (bn ? "ব্যবস্থাপক" : "For managers") : (bn ? "বাসিন্দা" : "For residents")}
                </button>
              ))}
            </div>
          </div>
          <div key={audience} className="vk-fade-up mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(([title, body]) => (
              <article key={title} className="group border-t-2 border-line pt-6 transition-colors hover:border-jade">
                <h3 className="text-base font-semibold text-pine">{title}</h3>
                <p className="mt-2.5 text-[15px] leading-relaxed text-muted">{body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-jade">
          {bn ? "কীভাবে কাজ করে" : "How it works"}
        </p>
        <div className="mt-10 grid gap-10 md:grid-cols-3">
          {[
            ["01", bn ? "বিল্ডিং যোগ করুন" : "Add your buildings", bn ? "তলা, রুম, সিট কয়েক মিনিটে। প্রতিটা বিল্ডিংয়ের কোড তৈরি হবে আপনার নামে — FAISAL01, FAISAL02।" : "Floors, rooms and seats in minutes. Each building gets a code from your name — FAISAL01, FAISAL02."],
            ["02", bn ? "কোডটা বলে দিন" : "Share the code", bn ? "বাসিন্দারা কোড লিখে নিজের রুম-সিট বেছে তথ্য দেন। আপনি শুধু অনুমোদন দেন।" : "Residents enter the code, choose their room and seat, and fill their own information. You just approve."],
            ["03", bn ? "মাসের ভাড়া তুলুন" : "Collect the month", bn ? "বিল, রিমাইন্ডার, পেমেন্ট আর রসিদ — সব এক ড্যাশবোর্ড থেকে।" : "Bills, reminders, payments and receipts run from one dashboard."],
          ].map(([n, title, body]) => (
            <article key={n}>
              <p className="font-display text-lg font-semibold text-jade">{n}</p>
              <h3 className="mt-3 font-display text-2xl font-semibold text-pine">{title}</h3>
              <p className="mt-2.5 leading-relaxed text-muted">{body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Pricing with animated counting */}
      <section id="pricing" className="mx-auto w-full max-w-6xl px-5 pb-20 sm:px-8">
        <div className="overflow-hidden rounded-[2rem] bg-pine px-6 py-12 text-white shadow-2xl sm:px-12">
          <div className="grid items-center gap-10 lg:grid-cols-[1fr_auto]">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-mint">{t("pricing")}</p>
              <h2 className="mt-4 font-display text-4xl font-semibold tracking-[-0.02em]">
                {bn ? "সিট প্রতি মাসে মাত্র ৳৫।" : "৳5 per seat, per month."}
              </h2>
              <p className="mt-4 max-w-xl leading-relaxed text-white/70">
                {bn
                  ? "ছোট ব্যবস্থাপক কম দেন, বড় ব্যবস্থাপক বেশি — বিল আসে সক্রিয় সিট অনুযায়ী, বিল্ডিং ধরে ধরে। ফ্রি পাইলট দিয়ে শুরু করুন।"
                  : "Smaller managers pay less, larger managers pay more — the bill follows your active seats, building by building. Start with a free pilot."}
              </p>
              <div className="mt-7 max-w-md">
                <label className="flex items-center justify-between text-sm text-white/70">
                  <span>{bn ? "সিট সংখ্যা" : "Number of seats"}</span>
                  <span className="font-bold text-white">{seats}</span>
                </label>
                <input type="range" min={10} max={500} step={10} value={seats}
                  onChange={(e) => setSeats(Number(e.target.value))}
                  className="mt-2 w-full accent-[#5EE2B0]" aria-label={bn ? "সিট সংখ্যা" : "Number of seats"} />
                <p className="mt-2 text-sm text-white/70">
                  {bn ? "মাসে" : "That is"}{" "}
                  <span className="font-display text-2xl font-semibold text-mint">৳{displayPrice.toLocaleString("en-IN")}</span>
                  {bn ? " মাত্র" : " a month"}
                </p>
              </div>
            </div>
            <Link href="/dashboard" className="vk-btn inline-flex justify-center bg-mint px-8 py-4 text-sm font-bold text-pine">
              {bn ? "ফ্রি পাইলট শুরু করুন" : "Start free pilot"}
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-6 px-5 py-10 sm:px-8 md:flex-row md:items-center">
          <Logo markClassName="h-9 w-9" />
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-muted">
            <Link href="/pricing" className="transition hover:text-pine">{t("pricing")}</Link>
            <Link href="/about" className="transition hover:text-pine">{t("about")}</Link>
            <Link href="/help" className="transition hover:text-pine">{t("help")}</Link>
            <Link href="/privacy" className="transition hover:text-pine">{t("privacy")}</Link>
            <Link href="/terms" className="transition hover:text-pine">{t("terms")}</Link>
          </nav>
          <p className="font-bangla text-sm text-muted">ভাড়া খাতা · English / বাংলা</p>
        </div>
      </footer>
      <InstallPrompt />
    </main>
  );
}
