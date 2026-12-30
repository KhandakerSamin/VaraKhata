"use client";

import Link from "next/link";
import { LangToggle, useLang } from "@/lib/i18n";
import Logo from "@/components/Logo";
import dynamic from "next/dynamic";

const InstallPrompt = dynamic(() => import("@/components/InstallPrompt"), { ssr: false });

const features = [
  {
    title: "Buildings, rooms, seats",
    body: "Set up a building once — floors, optional flats, rooms by sequence, whole-room or seat-wise rent. The structure matches how brokers already work.",
  },
  {
    title: "Monthly bills, automatically",
    body: "Every occupied seat gets a bill on the first of the month, with your deadline, utility setting and late fee applied the way you configured them.",
  },
  {
    title: "Paid, due, overdue — at a glance",
    body: "One calm dashboard shows who has paid, who is partly paid and who is still due, building by building and floor by floor.",
  },
  {
    title: "bKash payments, approved in a tap",
    body: "Tenants pay to your bKash QR or bank account and submit the TrxID. You approve once; the receipt and the ledger update together.",
  },
  {
    title: "Reminders without the rounds",
    body: "No more room-to-room collection trips. Send a WhatsApp reminder to everyone still due, straight from the due list.",
  },
  {
    title: "A portal for tenants too",
    body: "Tenants see their own seat and bill, copy your bKash number, submit the TrxID, raise a problem and give leave notice — from their phone.",
  },
  {
    title: "Reports owners understand",
    body: "Month collection building-wise and floor-wise, a printable owner statement, and CSV export whenever you need your data out.",
  },
  {
    title: "Vacancies that fill themselves",
    body: "Vacant seats and seats freeing next month sit on one board, ready to share on WhatsApp — the first step toward a public To-Let feed.",
  },
  {
    title: "Notices, advances, complaints",
    body: "Leave notices adjust the final month from advance, vacancies surface early, and tenant problems arrive as a tidy list — not phone calls.",
  },
];

const steps = [
  {
    n: "01",
    title: "Add your buildings",
    body: "Floors, rooms and seats in minutes, with bulk room numbers.",
  },
  {
    n: "02",
    title: "Invite tenants",
    body: "Each tenant fills their own profile from a link. No typing a hundred names.",
  },
  {
    n: "03",
    title: "Collect the month",
    body: "Bills, reminders, payments and receipts run from one dashboard.",
  },
];

export default function Home() {
  const { t } = useLang();
  return (
    <main id="main" className="min-h-screen bg-stone text-ink">
      {/* Header */}
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        <nav className="hidden items-center gap-8 text-sm font-medium text-muted md:flex">
          <a href="#features" className="transition hover:text-deep">
            {t("features")}
          </a>
          <a href="#how" className="transition hover:text-deep">
            {t("howItWorks")}
          </a>
          <Link href="/pricing" className="transition hover:text-deep">
            {t("pricing")}
          </Link>
          <Link href="/about" className="transition hover:text-deep">
            {t("about")}
          </Link>
          <Link href="/help" className="transition hover:text-deep">
            {t("help")}
          </Link>
          <Link href="/tolet" className="transition hover:text-deep">
            {t("tolet")}
          </Link>
          <Link href="/tenant" className="transition hover:text-deep">
            {t("tenantPortal")}
          </Link>
        </nav>
        <div className="flex items-center gap-3">
          <LangToggle />
          <Link
            href="/login"
            className="text-sm font-semibold text-pine transition hover:text-jade"
          >
            {t("login")}
          </Link>
          <Link
            href="/dashboard"
            className="rounded-full bg-deep px-5 py-2.5 text-sm font-semibold text-stone transition hover:bg-[#123a36]"
          >
            {t("openDashboard")}
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto w-full max-w-6xl px-5 pb-16 pt-10 sm:px-8 sm:pt-16">
        <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-brass">
              For brokers &amp; landlords in Bangladesh
            </p>
            <h1 className="mt-5 font-display text-5xl font-semibold leading-[1.05] tracking-[-0.02em] text-deep sm:text-6xl">
              The rent ledger,
              <br />
              kept properly.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
              VaraKhata replaces the notebook and the room-to-room rounds.
              Buildings, rooms, seats and monthly collections — in one calm
              workspace, built for how university-area brokers actually rent.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/dashboard"
                className="rounded-full bg-deep px-7 py-3.5 text-sm font-semibold text-stone transition hover:bg-[#123a36]"
              >
                See the dashboard
              </Link>
              <Link
                href="/tenant"
                className="rounded-full border border-line bg-white px-7 py-3.5 text-sm font-semibold text-deep transition hover:border-brass"
              >
                {t("tenantPortal")}
              </Link>
              <a
                href="#pricing"
                className="rounded-full border border-line bg-white px-7 py-3.5 text-sm font-semibold text-deep transition hover:border-brass"
              >
                ৳5 per seat / month
              </a>
            </div>
            <p className="mt-5 text-sm text-muted">
              Free pilot for your first buildings. No card, no setup fee.
            </p>
          </div>

          {/* Ledger preview */}
          <div className="rounded-3xl border border-line bg-white p-6 shadow-soft sm:p-7">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-display text-2xl font-semibold text-deep">
                  January 2027
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Deadline 12 Jan · 85 of 100 collected
                </p>
              </div>
              <span className="rounded-full bg-mist px-3 py-1 text-xs font-semibold text-deep">
                Building A
              </span>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3">
              <div className="rounded-2xl border border-line bg-stone p-4">
                <p className="text-xs text-muted">Collected</p>
                <p className="mt-1 text-lg font-bold tracking-tight text-deep">
                  ৳2,55,000
                </p>
              </div>
              <div className="rounded-2xl border border-line bg-stone p-4">
                <p className="text-xs text-muted">Still due</p>
                <p className="mt-1 text-lg font-bold tracking-tight text-deep">
                  15
                </p>
              </div>
              <div className="rounded-2xl border border-line bg-stone p-4">
                <p className="text-xs text-muted">Vacant seats</p>
                <p className="mt-1 text-lg font-bold tracking-tight text-deep">
                  4
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-2.5 text-sm">
              {[
                ["Room 301 · Rakib", "Paid", "bg-mist text-deep"],
                ["Room 302 · Sakib", "Due ৳1,500", "bg-[#F7ECD2] text-[#7A5A12]"],
                ["Room 401 · Tanvir", "Overdue", "bg-[#FBE9E7] text-[#93302A]"],
                ["Room 402 · Hasan", "Paid", "bg-mist text-deep"],
              ].map(([label, status, pill]) => (
                <div
                  key={label}
                  className="flex items-center justify-between rounded-xl border border-line px-4 py-3"
                >
                  <span className="font-medium">{label}</span>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${pill}`}
                  >
                    {status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="border-y border-line bg-white">
        <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-brass">
            What it does
          </p>
          <h2 className="mt-4 max-w-2xl font-display text-4xl font-semibold tracking-[-0.02em] text-deep">
            Everything the notebook did, without the notebook.
          </h2>
          <div className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <article key={feature.title} className="border-t border-line pt-6">
                <h3 className="text-base font-semibold text-deep">
                  {feature.title}
                </h3>
                <p className="mt-2.5 text-[15px] leading-relaxed text-muted">
                  {feature.body}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brass">
          How it works
        </p>
        <div className="mt-10 grid gap-10 md:grid-cols-3">
          {steps.map((step) => (
            <article key={step.n}>
              <p className="font-display text-lg font-semibold text-brass">
                {step.n}
              </p>
              <h3 className="mt-3 font-display text-2xl font-semibold text-deep">
                {step.title}
              </h3>
              <p className="mt-2.5 leading-relaxed text-muted">{step.body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="mx-auto w-full max-w-6xl px-5 pb-20 sm:px-8">
        <div className="rounded-3xl bg-deep px-6 py-12 text-stone sm:px-12">
          <div className="grid items-center gap-10 lg:grid-cols-[1fr_auto]">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-brass">
                {t("pricing")}
              </p>
              <h2 className="mt-4 font-display text-4xl font-semibold tracking-[-0.02em]">
                ৳5 per seat, per month.
              </h2>
              <p className="mt-4 max-w-xl leading-relaxed text-stone/75">
                A building with 100 tenants costs ৳500 a month. Smaller
                brokers pay less, larger brokers pay more — the bill follows
                your active seats, building by building. Start with a free
                pilot; pay only when it is earning its keep.
              </p>
            </div>
            <Link
              href="/dashboard"
              className="inline-flex justify-center rounded-full bg-jade px-8 py-4 text-sm font-bold text-white transition hover:bg-pine"
            >
              Start free pilot
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-line">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-6 px-5 py-10 sm:px-8 md:flex-row md:items-center">
          <Logo markClassName="h-9 w-9" />
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-muted">
            <Link href="/pricing" className="transition hover:text-deep">{t("pricing")}</Link>
            <Link href="/about" className="transition hover:text-deep">{t("about")}</Link>
            <Link href="/help" className="transition hover:text-deep">{t("help")}</Link>
            <Link href="/privacy" className="transition hover:text-deep">{t("privacy")}</Link>
            <Link href="/terms" className="transition hover:text-deep">{t("terms")}</Link>
          </nav>
          <p className="font-bangla text-sm text-muted">
            ভাড়া খাতা · English / বাংলা
          </p>
        </div>
      </footer>
          <InstallPrompt />
    </main>
  );
}
