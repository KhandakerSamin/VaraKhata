"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import Logo from "@/components/Logo";
import InstallPrompt from "@/components/InstallPrompt";
import { taka, useStore } from "@/lib/store";
import { LangToggle, useLang, type DictKey } from "@/lib/i18n";
import { clearSession, useSession } from "@/lib/session";
import { useRouter } from "next/navigation";

const NAV: { href: string; label: DictKey; icon: string }[] = [
  { href: "/dashboard", label: "overview", icon: "◈" },
  { href: "/dashboard/buildings", label: "buildings", icon: "▦" },
  { href: "/dashboard/tenants", label: "tenants", icon: "◉" },
  { href: "/dashboard/collections", label: "collections", icon: "৳" },
  { href: "/dashboard/vacancies", label: "vacancies", icon: "◇" },
  { href: "/dashboard/leads", label: "leads", icon: "✦" },
  { href: "/dashboard/expenses", label: "expenses", icon: "▣" },
  { href: "/dashboard/reports", label: "reports", icon: "▤" },
  { href: "/dashboard/settings", label: "settings", icon: "⚙" },
];

// Phone bottom bar stays at six — the rest live in the sidebar / overview.
const BOTTOM_NAV = NAV.filter((n) =>
  ["/dashboard", "/dashboard/buildings", "/dashboard/tenants",
   "/dashboard/collections", "/dashboard/leads", "/dashboard/reports"].includes(n.href),
);

function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { state, resetSample } = useStore();
  const { t } = useLang();
  const session = useSession();
  const router = useRouter();
  const activeSeats = state.seats.filter((s) => s.tenantId).length;

  return (
    <main id="main" className="min-h-screen bg-stone text-ink lg:grid lg:grid-cols-[260px_1fr]">
      {/* Sidebar — desktop */}
      <aside className="sticky top-0 hidden h-screen border-r border-line bg-pine px-6 py-7 text-white lg:flex lg:flex-col">
        <Logo tone="light" markClassName="h-10 w-10" />
        <p className="mt-3 text-sm leading-relaxed text-white/60">
          {t("brokerWorkspace")}
          <br />
          {state.buildings.length} {t("building")} · {activeSeats}{" "}
          {t("activeSeats")}
        </p>

        <nav className="mt-10 space-y-1 text-sm font-medium">
          {NAV.map((item) => {
            const active =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-4 py-2.5 transition ${
                  active
                    ? "bg-white/10 text-white"
                    : "text-white/60 hover:bg-white/5 hover:text-white"
                }`}
              >
                <span className="w-4 text-center text-mint">{item.icon}</span>
                {t(item.label)}
              </Link>
            );
          })}
        </nav>
        <Link
          href="/tolet"
          className="mt-6 flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-white/60 transition hover:bg-white/5 hover:text-white"
        >
          <span className="w-4 text-center text-mint">⌂</span>
          {t("tolet")}
        </Link>
        <Link
          href="/tenant"
          className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-white/60 transition hover:bg-white/5 hover:text-white"
        >
          <span className="w-4 text-center text-mint">◎</span>
          {t("tenantPortal")}
        </Link>
        <Link
          href="/caretaker"
          className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-white/60 transition hover:bg-white/5 hover:text-white"
        >
          <span className="w-4 text-center text-mint">☎</span>
          {t("caretaker")}
        </Link>
        <Link
          href="/admin"
          className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-white/60 transition hover:bg-white/5 hover:text-white"
        >
          <span className="w-4 text-center text-mint">⬡</span>
          {t("adminPreview")}
        </Link>

        <div className="mt-auto space-y-3">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm">
            <p className="font-semibold">{t("freePilot")}</p>
            <p className="mt-1 leading-relaxed text-white/60">
              {activeSeats} {t("activeSeats")} · {taka(activeSeats * 5)}
              {t("perMonthAfterPilot")}
            </p>
          </div>
          {session ? (
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm">
              <p className="text-white/60">{t("loggedInAs")}</p>
              <p className="mt-0.5 truncate font-semibold">
                {session.name || session.identifier}
              </p>
              <button
                type="button"
                className="mt-2 text-xs font-semibold text-mint transition hover:text-white"
                onClick={() => {
                  clearSession();
                  router.push("/login");
                }}
              >
                {t("logout")}
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="block rounded-xl px-4 py-2 text-sm font-semibold text-mint transition hover:bg-white/5 hover:text-white"
            >
              {t("login")} →
            </Link>
          )}
          <button
            type="button"
            onClick={() => {
              if (confirm(t("resetConfirm")))
                resetSample();
            }}
            className="w-full rounded-xl px-4 py-2 text-left text-xs font-medium text-white/50 transition hover:bg-white/5 hover:text-white"
          >
            {t("resetSample")}
          </button>
        </div>
      </aside>

      {/* Main column */}
      <section className="min-w-0 pb-24 lg:pb-0">
        <header className="flex items-center justify-between border-b border-line bg-white px-5 py-4 sm:px-8">
          <div className="lg:hidden">
            <Logo markClassName="h-9 w-9" />
          </div>
          <p className="hidden text-sm font-medium text-muted lg:block">
            {t(
              NAV.find((n) =>
                n.href === "/dashboard"
                  ? pathname === "/dashboard"
                  : pathname.startsWith(n.href),
              )?.label ?? "overview",
            )}
          </p>
          <div className="flex items-center gap-3">
            <LangToggle />
            <Link
              href="/"
              className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-pine transition hover:border-jade"
            >
              {t("viewSite")}
            </Link>
          </div>
        </header>

        {children}

        <footer className="mx-auto w-full max-w-6xl px-5 pb-8 sm:px-8">
          <p className="border-t border-line pt-4 text-xs text-muted">
            {t("localMode")}
          </p>
        </footer>
      </section>

      {/* Bottom nav — phone */}
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-line bg-white lg:hidden">
        {BOTTOM_NAV.map((item) => {
          const active =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold ${
                active ? "text-jade" : "text-muted"
              }`}
            >
              <span className="text-base leading-none">{item.icon}</span>
              {t(item.label)}
            </Link>
          );
        })}
      </nav>
      <InstallPrompt />
    </main>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <Shell>{children}</Shell>;
}
