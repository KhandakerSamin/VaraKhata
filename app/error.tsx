"use client";

import Link from "next/link";
import Logo from "@/components/Logo";
import { useLang } from "@/lib/i18n";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const { t } = useLang();
  return (
    <main id="main" className="flex min-h-screen flex-col items-center justify-center bg-stone px-5 text-center text-ink">
      <Logo markClassName="h-14 w-14" wordmark={false} />
      <h1 className="mt-8 font-display text-3xl font-semibold text-deep">{t("errorTitle")}</h1>
      <p className="mt-3 max-w-md leading-relaxed text-muted">{t("errorNote")}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-full bg-deep px-6 py-3 text-sm font-semibold text-stone transition hover:bg-jade"
        >
          {t("tryAgain")}
        </button>
        <Link href="/" className="rounded-full border border-line bg-white px-6 py-3 text-sm font-semibold text-deep transition hover:border-jade">
          {t("backHome")}
        </Link>
      </div>
    </main>
  );
}
