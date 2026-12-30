"use client";

import Link from "next/link";
import Logo from "@/components/Logo";
import { useLang } from "@/lib/i18n";

export default function NotFound() {
  const { t } = useLang();
  return (
    <main id="main" className="flex min-h-screen flex-col items-center justify-center bg-ground px-5 text-center text-ink">
      <Logo markClassName="h-14 w-14" wordmark={false} />
      <p className="mt-8 font-display text-6xl font-semibold text-pine">404</p>
      <h1 className="mt-3 vk-h-section text-3xl">{t("notFoundTitle")}</h1>
      <p className="mt-3 max-w-md leading-relaxed text-muted">{t("notFoundNote")}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="rounded-full bg-pine px-6 py-3 text-sm font-semibold text-ground transition hover:bg-jade">
          {t("backHome")}
        </Link>
        <Link href="/tolet" className="vk-btn vk-btn-ghost">
          {t("tolet")}
        </Link>
      </div>
    </main>
  );
}
