"use client";

/**
 * Homepage — redesign following Sir's VaraKhata_Home_Concept.html:
 * floating pill nav, huge headline with mint underline sweep, ruled
 * notebook ledger with stamp animations, pine building-code band,
 * tappable building view, dashed month timeline, To-Let tickets,
 * pricing seat slider, pine footer with giant ভাড়া খাতা wordmark.
 * Real functionality kept: code entry navigates to /building/[code],
 * EN/BN i18n, Manager/Resident wording, Pine/Jade/Mint brand.
 * Scaled up (1280px container) with hero trust strip, feature chips
 * and a rich multi-column footer per Sir's feedback.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import Logo from "@/components/Logo";
import BuildingCodeEntry from "@/components/BuildingCodeEntry";
import { LangToggle, useLang } from "@/lib/i18n";

const InstallPrompt = dynamic(() => import("@/components/InstallPrompt"), { ssr: false });

function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.classList.add("in");
      return;
    }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && e.target.classList.add("in")),
      { threshold: 0.1 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={`vk-reveal ${className}`}>
      {children}
    </div>
  );
}

type SeatStatus = "Paid" | "Due" | "Vacant";
const seatStatus = (floor: number, room: number): SeatStatus =>
  (["Paid", "Paid", "Due", "Paid", "Vacant"] as SeatStatus[])[(floor * 3 + room) % 5];

export default function Home() {
  const { lang, t } = useLang();
  const bn = lang === "bn";
  const num = (v: number) => v.toLocaleString(bn ? "bn-BD" : "en-IN");
  const [seat, setSeat] = useState<{ room: number; status: SeatStatus } | null>(null);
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

  const statusWord = (s: SeatStatus) =>
    s === "Paid" ? t("homePaid") : s === "Due" ? t("homeDue") : t("homeVacant");

  const ledger: [string, string, string, string][] = [
    [`301 · Rakib`, t("homePaid"), "#0B7558", ".6s"],
    [`302 · Sakib`, t("homeDue"), "#B06F00", "1.3s"],
    [`401 · Tanvir`, t("homeOverdue"), "#D0473B", "2s"],
    [`402 · Hasan`, t("homePaid"), "#0B7558", "2.7s"],
    [`403 · Nabil`, t("homePaid"), "#0B7558", "3.4s"],
    [`501 · Arif`, t("homeDue"), "#B06F00", "4.1s"],
  ];

  const chips: string[] = bn
    ? ["বিকাশ TrxID যাচাই", "হোয়াটসঅ্যাপ রিমাইন্ডার", "বাসিন্দার লগইন লাগে না", "English / বাংলা"]
    : ["bKash TrxID check", "WhatsApp reminders", "Residents need no login", "English / বাংলা"];

  const stats: [string, string][] = bn
    ? [
        [`${num(100)}`, "নমুনা ভবনের সিট"],
        [`${num(85)}/${num(100)}`, "এই মাসে সংগৃহীত"],
        [`৳${num(255000)}`, "নমুনা মাসিক আদায়"],
        [`${num(2)} মাস`, "ফ্রি পাইলট"],
      ]
    : [
        [`${num(100)}`, "seats in the sample building"],
        [`${num(85)}/${num(100)}`, "collected this month"],
        [`৳${num(255000)}`, "sample monthly collection"],
        [`${num(2)} months`, "free pilot to start"],
      ];

  const month: [string, string][] = bn
    ? [
        ["১ তারিখ: বিল তৈরি", "প্রতিটি ভাড়া দেওয়া সিটের বিল নিজে থেকে।"],
        ["রিমাইন্ডার পাঠান", "বাকির তালিকা থেকে সরাসরি হোয়াটসঅ্যাপে।"],
        ["পেমেন্ট অনুমোদন", "বিকাশ TrxID মিলিয়ে এক চাপে।"],
        ["মালিকের রিপোর্ট", "আয়, খরচ আর নিট হিসাব।"],
      ]
    : [
        ["Day 1: Bills are made", "Every occupied seat gets one automatically."],
        ["Send reminders", "WhatsApp, straight from the due list."],
        ["Approve payments", "Check the bKash TrxID and tap once."],
        ["Owner report", "Collections, expenses and net."],
      ];

  const tickets: [string, number][] = [
    [t("homeSingleSeat"), 2500],
    [t("homeSharedSeat"), 1800],
    [t("homeWholeRoom"), 7000],
  ];

  const footerCols: { heading: string; links: [string, string][] }[] = [
    {
      heading: bn ? "পণ্য" : "Product",
      links: [
        [bn ? "ড্যাশবোর্ড" : "Dashboard", "/dashboard"],
        [t("tolet"), "/tolet"],
        [t("pricing"), "/pricing"],
        [bn ? "পাইলট কিট" : "Pilot Kit", "/dashboard/pilot"],
      ],
    },
    {
      heading: bn ? "কোম্পানি" : "Company",
      links: [
        [t("about"), "/about"],
        [t("help"), "/help"],
      ],
    },
    {
      heading: bn ? "সহায়তা" : "Support",
      links: [
        [t("help"), "/help"],
        [t("privacy"), "/privacy"],
        [t("terms"), "/terms"],
        [bn ? "ব্যবস্থাপক লগইন" : "Manager login", "/login"],
      ],
    },
  ];

  return (
    <main id="main" className="vk-home min-h-screen">
      {/* Floating pill nav */}
      <nav className="vk-home-nav" aria-label="Main">
        <Link href="/" aria-label="VaraKhata home">
          <Logo markClassName="h-11 w-11" />
        </Link>
        <div className="m text-base font-semibold">
          <a href="#building" className="transition hover:text-jade">{t("homeNavBuilding")}</a>
          <a href="#month" className="transition hover:text-jade">{t("homeNavMonth")}</a>
          <Link href="/tolet" className="transition hover:text-jade">{t("tolet")}</Link>
          <Link href="/pricing" className="transition hover:text-jade">{t("pricing")}</Link>
        </div>
        <LangToggle />
        <Link href="/dashboard" className="vk-btn hidden bg-jade px-7 py-3 text-base font-bold text-white sm:inline-flex">
          {t("homeStartFree")}
        </Link>
      </nav>

      {/* Hero */}
      <section className="mx-auto w-full max-w-[1280px] px-5 pb-[110px] pt-[88px] sm:px-10">
        <div className="grid items-center gap-14 lg:grid-cols-[1.1fr_1fr]">
          <div className="vk-fade-up">
            <h1 className="vk-home-h1">
              {t("homeHeroA")} <span className="vk-underline">{t("homeHeroB")}</span>
            </h1>
            <p className="mt-7 max-w-2xl text-xl leading-relaxed opacity-75">{t("homeHeroSub")}</p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Link href="/dashboard" className="vk-btn bg-jade px-9 py-4 text-base font-bold text-white">
                {t("homeSeeDashboard")}
              </Link>
              <a href="#code" className="vk-btn border px-9 py-4 text-base font-bold" style={{ borderColor: "var(--home-line)", background: "var(--home-card)" }}>
                {t("homeHaveCode")}
              </a>
            </div>
            <ul className="mt-8 flex flex-wrap gap-2.5" aria-label={bn ? "সুবিধা" : "Features"}>
              {chips.map((chip) => (
                <li key={chip} className="vk-home-chip">{chip}</li>
              ))}
            </ul>
            <p className="mt-6 text-base opacity-70">
              <Link href="/login" className="font-semibold text-jade underline-offset-2 hover:underline">
                {bn ? "ব্যবস্থাপক লগইন" : "Manager login"}
              </Link>
            </p>
          </div>

          {/* Ruled notebook ledger */}
          <div className="vk-khata vk-fade-up" role="img" aria-label={bn ? "নমুনা খাতা" : "Sample ledger"} style={{ animationDelay: "120ms" }}>
            <div className="vk-khata-row">
              <b className="text-lg">{t("homeSample")}</b>
              <span className="rounded-full bg-mist px-4 py-1.5 text-sm font-bold tracking-widest text-pine">FAISAL01</span>
            </div>
            {ledger.map(([label, stamp, color, delay]) => (
              <div key={label} className="vk-khata-row">
                <span className="text-lg font-medium">{label}</span>
                <span className="vk-stamp" style={{ color, animationDelay: delay }}>{stamp}</span>
              </div>
            ))}
            <div className="vk-khata-row">
              <span className="text-base font-semibold opacity-75">
                {bn ? `মোট · ${num(85)}/${num(100)} সংগৃহীত` : `Total · ${num(85)} of ${num(100)} collected`}
              </span>
              <span className="text-2xl font-extrabold">৳{num(255000)}</span>
            </div>
          </div>
        </div>

        {/* Trust strip — sample-building numbers, labelled as sample above */}
        <Reveal className="mt-16">
          <dl className="vk-home-stats grid grid-cols-2 lg:grid-cols-4">
            {stats.map(([value, label]) => (
              <div key={label} className="vk-home-stat">
                <dt className="order-2 mt-1 text-base opacity-70">{label}</dt>
                <dd className="order-1 text-4xl font-extrabold tracking-tight sm:text-5xl">{value}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </section>

      {/* Pine building-code band — real entry, navigates to /building/[code] */}
      <section id="code" className="mx-auto w-full max-w-[1280px] scroll-mt-28 px-5 sm:px-10">
        <Reveal>
          <div className="vk-code-band flex flex-wrap items-center justify-between gap-8">
            <div className="max-w-xl">
              <h2 className="text-3xl font-bold sm:text-4xl">{t("homeCodeTitle")}</h2>
              <p className="mt-2 text-lg text-white/70">{t("homeCodeSub")}</p>
            </div>
            <div className="w-full max-w-xl">
              <BuildingCodeEntry compact />
            </div>
          </div>
        </Reveal>
      </section>

      {/* Tappable building */}
      <section id="building" className="mx-auto grid w-full max-w-[1280px] scroll-mt-24 items-center gap-14 px-5 py-[110px] sm:px-10 lg:grid-cols-2">
        <Reveal>
          <h2 className="vk-home-h2">{t("homeBuildingTitle")}</h2>
          <p className="mt-5 text-xl leading-relaxed opacity-75">{t("homeBuildingSub")}</p>
          <h3 aria-live="polite" className="mt-10 text-3xl font-bold text-jade">
            {seat ? `${t("homeRoom")} ${num(seat.room)} · ${statusWord(seat.status)}` : "—"}
          </h3>
        </Reveal>
        <Reveal>
          <div className="vk-roof" aria-hidden />
          <div className="grid gap-3 pt-3">
            {[4, 3, 2, 1].map((floor) => (
              <div key={floor} className="grid grid-cols-4 gap-3">
                {[1, 2, 3, 4].map((room) => {
                  const status = seatStatus(floor, room);
                  const roomNo = floor * 100 + room;
                  return (
                    <button
                      key={roomNo}
                      type="button"
                      aria-pressed={seat?.room === roomNo}
                      onClick={() => setSeat({ room: roomNo, status })}
                      className={`vk-seat vk-seat-${status.toLowerCase()}`}
                    >
                      {num(roomNo)}
                      <br />
                      <small className="font-semibold opacity-80">{statusWord(status)}</small>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {/* One month timeline */}
      <section id="month" className="mx-auto grid w-full max-w-[1280px] scroll-mt-24 gap-14 px-5 py-[110px] sm:px-10 lg:grid-cols-2">
        <Reveal>
          <h2 className="vk-home-h2">{t("homeMonthTitle")}</h2>
          <p className="mt-5 max-w-xl text-xl leading-relaxed opacity-75">
            {bn
              ? "বিল থেকে মালিকের রিপোর্ট — পুরো মাসটা এক খাতায়, ধাপে ধাপে।"
              : "From the first bill to the owner report — the whole month in one khata, step by step."}
          </p>
        </Reveal>
        <div className="vk-timeline">
          {month.map(([title, body]) => (
            <Reveal key={title}>
              <div>
                <h3 className="text-2xl font-bold">{title}</h3>
                <p className="mt-1.5 text-lg leading-relaxed opacity-75">{body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* To-Let tickets */}
      <section id="tolet" className="mx-auto w-full max-w-[1280px] scroll-mt-24 px-5 py-[110px] sm:px-10">
        <h2 className="vk-home-h2">{t("homeToLetTitle")}</h2>
        <p className="mt-4 text-lg opacity-75">
          <Link href="/tolet" className="font-semibold text-jade underline-offset-2 hover:underline">
            {t("homeSampleListings")} →
          </Link>
        </p>
        <div className="mt-12 grid gap-6 sm:grid-cols-3">
          {tickets.map(([label, price]) => (
            <Reveal key={label}>
              <Link href="/tolet" className="vk-ticket">
                <span className="text-lg font-semibold opacity-80">{label}</span>
                <strong className="vk-ticket-price">
                  ৳{num(price)}
                  <small className="text-base font-semibold opacity-60">{t("homePerMonth")}</small>
                </strong>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Pricing slider */}
      <section id="price" className="mx-auto grid w-full max-w-[1280px] scroll-mt-24 items-center gap-14 px-5 py-[110px] sm:px-10 lg:grid-cols-2">
        <Reveal>
          <h2 className="vk-home-h2">{t("homePriceTitle")}</h2>
          <p className="mt-5 text-xl leading-relaxed opacity-75">{t("homePriceSub")}</p>
          <Link href="/pricing" className="mt-5 inline-block text-lg font-semibold text-jade underline-offset-2 hover:underline">
            {t("pricing")} →
          </Link>
        </Reveal>
        <Reveal>
          <div className="vk-ticket">
            <label htmlFor="home-seats" className="flex items-center justify-between text-lg font-semibold">
              <span>{t("homeSeats")}</span>
              <span className="tabular text-2xl font-extrabold">{num(seats)}</span>
            </label>
            <input
              id="home-seats"
              type="range"
              min={10}
              max={500}
              step={10}
              value={seats}
              onChange={(e) => setSeats(Number(e.target.value))}
              className="mt-6 h-2 w-full accent-jade"
              aria-label={t("homeSeats")}
            />
            <strong className="vk-ticket-price tabular">
              ৳{num(displayPrice)}
              <small className="text-base font-semibold opacity-60">{t("homePerMonth")}</small>
            </strong>
          </div>
        </Reveal>
      </section>

      {/* Rich pine footer, giant wordmark */}
      <footer className="vk-home-footer px-5 sm:px-10">
        <div className="mx-auto w-full max-w-[1280px]">
          {/* Top CTA row */}
          <div className="flex flex-wrap items-end justify-between gap-8 border-b border-white/10 py-16">
            <div className="max-w-2xl">
              <h2 className="vk-home-h2">{t("homeFooterCta")}</h2>
              <p className="mt-4 text-xl leading-relaxed text-white/70">
                {bn
                  ? "প্রথম দুই মাস ফ্রি পাইলট। বাসিন্দারা বিল্ডিং কোড দিয়েই ঢোকেন — কোনো লগইন লাগে না।"
                  : "Start with a two-month free pilot. Residents enter with a building code — never a login."}
              </p>
            </div>
            <div className="flex flex-wrap gap-4">
              <Link href="/dashboard" className="vk-btn bg-jade px-9 py-4 text-base font-bold text-white">
                {t("homeStartFree")}
              </Link>
              <a href="#code" className="vk-btn border border-white/25 px-9 py-4 text-base font-bold text-white transition hover:border-mint hover:text-mint">
                {t("homeHaveCode")}
              </a>
            </div>
          </div>

          {/* Link columns */}
          <div className="grid gap-12 py-16 sm:grid-cols-2 lg:grid-cols-[1.7fr_1fr_1fr_1fr_1.3fr]">
            <div>
              <Link href="/" aria-label="VaraKhata home" className="inline-block">
                <Logo tone="light" markClassName="h-12 w-12" />
              </Link>
              <p className="mt-5 max-w-sm text-lg leading-relaxed text-white/70">
                {bn
                  ? "ভবন, রুম, সিট আর মাসিক ভাড়া আদায় — ব্যবস্থাপকের খাতা, এবার গোছানো।"
                  : "Buildings, rooms, seats and monthly collections — the manager's khata, kept properly."}
              </p>
              <p className="mt-5 flex flex-wrap gap-2.5" aria-label={bn ? "ভাষা" : "Languages"}>
                <span className="vk-footer-chip">English</span>
                <span className="vk-footer-chip">বাংলা</span>
              </p>
              <p className="mt-5 text-base font-semibold text-mint">
                {bn ? "বাংলাদেশে তৈরি" : "Made in Bangladesh"}
              </p>
            </div>

            {footerCols.map((col) => (
              <nav key={col.heading} aria-label={col.heading}>
                <h3 className="vk-footer-h">{col.heading}</h3>
                <ul className="mt-5 space-y-3.5">
                  {col.links.map(([label, href]) => (
                    <li key={`${col.heading}-${href}-${label}`}>
                      <Link href={href} className="vk-footer-link">{label}</Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}

            <div>
              <h3 className="vk-footer-h">{bn ? "যোগাযোগ" : "Contact"}</h3>
              <p className="mt-5 text-lg leading-relaxed text-white/70">
                {bn
                  ? "বাসিন্দা হলে বিল্ডিং কোড দিয়ে ঢুকুন। ব্যবস্থাপক হলে লগইন করুন।"
                  : "Residents enter with a building code. Managers sign in to their dashboard."}
              </p>
              <ul className="mt-5 space-y-3.5">
                <li>
                  <a href="#code" className="vk-footer-link">{bn ? "বিল্ডিং কোড দিন" : "Enter a building code"}</a>
                </li>
                <li>
                  <Link href="/login" className="vk-footer-link">{bn ? "ব্যবস্থাপক লগইন" : "Manager login"}</Link>
                </li>
                <li>
                  <Link href="/help" className="vk-footer-link">{bn ? "সাহায্য কেন্দ্র" : "Help centre"}</Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="big font-bangla" aria-hidden="true">ভাড়া খাতা</div>

          {/* Bottom bar */}
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-white/10 py-8 text-base text-white/60">
            <p>© 2027 VaraKhata. {bn ? "সর্বস্বত্ব সংরক্ষিত।" : "All rights reserved."}</p>
            <p className="font-semibold text-white/75">{bn ? "বাংলাদেশে তৈরি" : "Made in Bangladesh"}</p>
            <nav aria-label={bn ? "আইনি" : "Legal"} className="flex flex-wrap gap-x-6 gap-y-2 font-medium">
              <Link href="/privacy" className="transition hover:text-mint">{t("privacy")}</Link>
              <Link href="/terms" className="transition hover:text-mint">{t("terms")}</Link>
              <Link href="/help" className="transition hover:text-mint">{t("help")}</Link>
            </nav>
          </div>
        </div>
      </footer>
      <InstallPrompt />
    </main>
  );
}
