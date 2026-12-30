"use client";

import Link from "next/link";
import Logo from "@/components/Logo";
import { useLang } from "@/lib/i18n";

export default function OfflinePage() {
  const { t } = useLang();
  return (
    <main id="main" className="flex min-h-screen flex-col items-center justify-center bg-ground px-5 text-center text-ink">
      <Logo markClassName="h-14 w-14" />
      <h1 className="mt-8 vk-h-page">
        {t("offlineTitle")}
      </h1>
      <p className="mt-3 max-w-sm text-muted">{t("offlineNote")}</p>
      <Link
        href="/"
        className="mt-6 vk-btn vk-btn-primary"
      >
        {t("backHome")}
      </Link>
    </main>
  );
}
