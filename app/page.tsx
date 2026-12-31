"use client";

/**
 * Homepage — redesign following Sir's VaraKhata_Home_Concept.html:
 * floating pill nav, huge headline with mint underline sweep, ruled
 * notebook ledger with stamp animations, pine building-code band,
 * tappable building view, dashed month timeline, To-Let tickets,
 * pricing seat slider, pine footer with giant ভাড়া খাতা wordmark.
 * Real functionality kept: code entry navigates to /building/[code],
 * EN/BN i18n, Manager/Resident wording, Pine/Jade/Mint brand.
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

  return (
    <main id="main" className="vk-home min-h-screen">
      {/* Floating pill nav */}
      <nav className="vk-home-nav" aria-label="Main">
        <Link href="/" aria-label="VaraKhata home">
          <Logo markClassName="h-9 w-9" />
        </Link>
        <div className="m text-sm font-semibold">
          <a href="#building" className="transition hover:text-jade">{t("homeNavBuilding")}</a>
          <a href="#month" className="transition hover:text-jade">{t("homeNavMonth")}</a>
          <Link href="/tolet" className="transition hover:text-jade">{t("tolet")}</Link>
          <Link href="/pricing" className="transition hover:text-jade">{t("pricing")}</Link>
        </div>
        <LangToggle />
        <Link href="/dashboard" className="vk-btn hidden bg-jade px-5 text-sm font-bold text-white sm:inline-flex">
          {t("homeStartFree")}
        </Link>
      </nav>

      {/* Hero */}
      <section className="mx-auto grid w-full max-w-[1100px] items-center gap-12 px-5 py-[72px] sm:px-8 lg:grid-cols-[1.1fr_1fr]">
        <div className="vk-fade-up">
          <h1 className="vk-home-h1">
            {t("homeHeroA")} <span className="vk-underline">{t("homeHeroB")}</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed opacity-75">{t("homeHeroSub")}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/dashboard" className="vk-btn bg-jade px-7 py-3.5 text-sm font-bold text-white">
              {t("homeSeeDashboard")}
            </Link>
            <a href="#code" className="vk-btn border px-7 py-3.5 text-sm font-bold" style={{ borderColor: "var(--home-line)", background: "var(--home-card)" }}>
              {t("homeHaveCode")}
            </a>
          </div>
          <p className="mt-5 text-sm opacity-70">
            <Link href="/login" className="font-semibold text-jade underline-offset-2 hover:underline">
              {bn ? "ব্যবস্থাপক লগইন" : "Manager login"}
            </Link>
          </p>
        </div>

        {/* Ruled notebook ledger */}
        <div className="vk-khata vk-fade-up" role="img" aria-label={bn ? "নমুনা খাতা" : "Sample ledger"} style={{ animationDelay: "120ms" }}>
          <div className="vk-khata-row">
            <b>{t("homeSample")}</b>
            <span className="rounded-full bg-mist px-3 py-1 text-xs font-bold tracking-widest text-pine">FAISAL01</span>
          </div>
          {ledger.map(([label, stamp, color, delay]) => (
            <div key={label} className="vk-khata-row">
              <span className="font-medium">{label}</span>
              <span className="vk-stamp" style={{ color, animationDelay: delay }}>{stamp}</span>
            </div>
          ))}
          <div className="vk-khata-row text-sm opacity-70">
            <span>{bn ? "৮৫/১০০ সংগৃহীত" : "85 of 100 collected"}</span>
            <span className="font-bold">৳{num(255000)}</span>
          </div>
        </div>
      </section>

      {/* Pine building-code band — real entry, navigates to /building/[code] */}
      <section id="code" className="mx-auto w-full max-w-[1100px] scroll-mt-28 px-5 sm:px-8">
        <Reveal>
          <div className="vk-code-band flex flex-wrap items-center justify-between gap-6">
            <div>
              <h2 className="text-2xl font-bold">{t("homeCodeTitle")}</h2>
              <p className="mt-1 text-white/70">{t("homeCodeSub")}</p>
            </div>
            <div className="w-full max-w-md">
              <BuildingCodeEntry compact />
            </div>
          </div>
        </Reveal>
      </section>

      {/* Tappable building */}
      <section id="building" className="mx-auto grid w-full max-w-[1100px] scroll-mt-24 items-center gap-12 px-5 py-[72px] sm:px-8 lg:grid-cols-2">
        <Reveal>
          <h2 className="vk-home-h2">{t("homeBuildingTitle")}</h2>
          <p className="mt-4 text-lg opacity-75">{t("homeBuildingSub")}</p>
          <h3 aria-live="polite" className="mt-8 text-2xl font-bold text-jade">
            {seat ? `${t("homeRoom")} ${num(seat.room)} · ${statusWord(seat.status)}` : "—"}
          </h3>
        </Reveal>
        <Reveal>
          <div className="vk-roof" aria-hidden />
          <div className="grid gap-2 pt-2">
            {[4, 3, 2, 1].map((floor) => (
              <div key={floor} className="grid grid-cols-4 gap-2">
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
      <section id="month" className="mx-auto grid w-full max-w-[1100px] scroll-mt-24 gap-12 px-5 py-[72px] sm:px-8 lg:grid-cols-2">
        <Reveal>
          <h2 className="vk-home-h2">{t("homeMonthTitle")}</h2>
        </Reveal>
        <div className="vk-timeline">
          {month.map(([title, body]) => (
            <Reveal key={title}>
              <div>
                <h3 className="text-xl font-bold">{title}</h3>
                <p className="mt-1 opacity-75">{body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* To-Let tickets */}
      <section id="tolet" className="mx-auto w-full max-w-[1100px] scroll-mt-24 px-5 py-[72px] sm:px-8">
        <h2 className="vk-home-h2">{t("homeToLetTitle")}</h2>
        <p className="mt-3 opacity-75">
          <Link href="/tolet" className="font-semibold text-jade underline-offset-2 hover:underline">
            {t("homeSampleListings")} →
          </Link>
        </p>
        <div className="mt-10 grid gap-5 sm:grid-cols-3">
          {tickets.map(([label, price]) => (
            <Reveal key={label}>
              <Link href="/tolet" className="vk-ticket">
                <span className="font-semibold opacity-80">{label}</span>
                <strong className="vk-ticket-price">
                  ৳{num(price)}
                  <small className="text-sm font-semibold opacity-60">{t("homePerMonth")}</small>
                </strong>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Pricing slider */}
      <section id="price" className="mx-auto grid w-full max-w-[1100px] scroll-mt-24 items-center gap-12 px-5 py-[72px] sm:px-8 lg:grid-cols-2">
        <Reveal>
          <h2 className="vk-home-h2">{t("homePriceTitle")}</h2>
          <p className="mt-4 text-lg opacity-75">{t("homePriceSub")}</p>
          <Link href="/pricing" className="mt-4 inline-block font-semibold text-jade underline-offset-2 hover:underline">
            {t("pricing")} →
          </Link>
        </Reveal>
        <Reveal>
          <div className="vk-ticket">
            <label htmlFor="home-seats" className="flex items-center justify-between font-semibold">
              <span>{t("homeSeats")}</span>
              <span className="tabular">{num(seats)}</span>
            </label>
            <input
              id="home-seats"
              type="range"
              min={10}
              max={500}
              step={10}
              value={seats}
              onChange={(e) => setSeats(Number(e.target.value))}
              className="mt-4 w-full accent-jade"
              aria-label={t("homeSeats")}
            />
            <strong className="vk-ticket-price tabular">
              ৳{num(displayPrice)}
              <small className="text-sm font-semibold opacity-60">{t("homePerMonth")}</small>
            </strong>
          </div>
        </Reveal>
      </section>

      {/* Pine footer, giant wordmark */}
      <footer className="vk-home-footer px-5 pb-8 pt-[72px] sm:px-8">
        <div className="mx-auto w-full max-w-[1100px]">
          <h2 className="vk-home-h2">{t("homeFooterCta")}</h2>
          <Link href="/dashboard" className="vk-btn mt-6 bg-jade px-7 py-3.5 text-sm font-bold text-white">
            {t("homeStartFree")}
          </Link>
          <div className="big font-bangla" aria-hidden="true">ভাড়া খাতা</div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-white/70">
            <Link href="/about" className="transition hover:text-mint">{t("about")}</Link>
            <Link href="/help" className="transition hover:text-mint">{t("help")}</Link>
            <Link href="/privacy" className="transition hover:text-mint">{t("privacy")}</Link>
            <Link href="/terms" className="transition hover:text-mint">{t("terms")}</Link>
            <Link href="/pricing" className="transition hover:text-mint">{t("pricing")}</Link>
          </nav>
        </div>
      </footer>
      <InstallPrompt />
    </main>
  );
}
