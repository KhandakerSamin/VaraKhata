"use client";

import Link from "next/link";
import Logo from "@/components/Logo";
import { useLang } from "@/lib/i18n";

export default function OfflinePage() {
  const { t } = useLang();
  return (
    <main id="main" className="flex min-h-screen flex-col items-center justify-center bg-stone px-5 text-center text-ink">
      <Logo markClassName="h-14 w-14" />
      <h1 className="mt-8 font-display text-4xl font-semibold tracking-[-0.02em] text-pine">
        {t("offlineTitle")}
      </h1>
      <p className="mt-3 max-w-sm text-muted">{t("offlineNote")}</p>
      <Link
        href="/"
        className="mt-6 rounded-full bg-pine px-6 py-3 text-sm font-semibold text-white transition hover:bg-jade"
      >
        {t("backHome")}
      </Link>
    </main>
  );
}
