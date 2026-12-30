"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import Logo from "@/components/Logo";
import { LangToggle, useLang } from "@/lib/i18n";

/** Shared header/footer for public pages (pricing, about, help, legal). */
export default function PublicShell({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children: ReactNode;
}) {
  const { t } = useLang();
  const nav: [string, string][] = [
    ["/pricing", t("pricing")],
    ["/about", t("about")],
    ["/help", t("help")],
    ["/tolet", t("tolet")],
  ];
  return (
    <div className="min-h-screen bg-stone text-ink">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <Link href="/" aria-label="VaraKhata — home">
          <Logo markClassName="h-10 w-10" />
        </Link>
        <nav aria-label="Public" className="hidden items-center gap-7 text-sm font-medium text-muted md:flex">
          {nav.map(([href, label]) => (
            <Link key={href} href={href} className="transition hover:text-deep">
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <LangToggle />
          <Link
            href="/dashboard"
            className="rounded-full bg-deep px-5 py-2.5 text-sm font-semibold text-stone transition hover:bg-jade"
          >
            {t("openDashboard")}
          </Link>
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-4xl px-5 pb-20 pt-8 sm:px-8 sm:pt-12">
        <h1 className="font-display text-4xl font-semibold tracking-[-0.02em] text-deep sm:text-5xl">
          {title}
        </h1>
        {intro && <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">{intro}</p>}
        <div className="mt-10">{children}</div>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 py-10 sm:px-8 md:flex-row md:items-center md:justify-between">
          <Logo markClassName="h-9 w-9" />
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-muted">
            {[...nav, ["/privacy", t("privacy")], ["/terms", t("terms")]].map(([href, label]) => (
              <Link key={href} href={href} className="transition hover:text-deep">
                {label}
              </Link>
            ))}
          </nav>
          <p className="font-bangla text-sm text-muted">ভাড়া খাতা · English / বাংলা</p>
        </div>
      </footer>
    </div>
  );
}

export function Section({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section className="mt-10 first:mt-0">
      <h2 className="font-display text-2xl font-semibold text-deep">{heading}</h2>
      <div className="mt-3 space-y-3 leading-relaxed text-muted">{children}</div>
    </section>
  );
}
