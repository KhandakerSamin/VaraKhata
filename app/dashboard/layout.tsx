"use client";

/**
 * Manager dashboard shell — wide deep-pine sidebar (brand block, manager
 * workspace card, sectioned nav with live badges + sliding active pill),
 * frosted topbar (month, quick-search entry, building-code chip, language
 * toggle, account popover), subtle ledger-tinted content ground, and a
 * floating phone bottom bar. All routes/session/logout behaviour preserved.
 */

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Logo from "@/components/Logo";
import InstallPrompt from "@/components/InstallPrompt";
import { OriginPopover, usePrefersReducedMotion } from "@/components/motion";
import { billStatus, monthKey, taka, useStore } from "@/lib/store";
import { LangToggle, useLang, type DictKey } from "@/lib/i18n";
import { clearSession, useSession } from "@/lib/session";

type Section = "overview" | "manage" | "grow" | "account";

const NAV: { href: string; label: DictKey; icon: string; section: Section }[] = [
  { href: "/dashboard", label: "overview", icon: "◈", section: "overview" },
  { href: "/dashboard/reports", label: "reports", icon: "▤", section: "overview" },
  { href: "/dashboard/buildings", label: "buildings", icon: "▦", section: "manage" },
  { href: "/dashboard/tenants", label: "tenants", icon: "◉", section: "manage" },
  { href: "/dashboard/collections", label: "collections", icon: "৳", section: "manage" },
  { href: "/dashboard/vacancies", label: "vacancies", icon: "◇", section: "manage" },
  { href: "/dashboard/expenses", label: "expenses", icon: "▣", section: "manage" },
  { href: "/dashboard/leads", label: "leads", icon: "✦", section: "grow" },
  { href: "/dashboard/pilot", label: "pilotKit", icon: "✈", section: "grow" },
  { href: "/dashboard/settings", label: "settings", icon: "⚙", section: "account" },
];

const EXTRA_LINKS: { href: string; label: DictKey; icon: string }[] = [
  { href: "/tolet", label: "tolet", icon: "⌂" },
  { href: "/tenant", label: "tenantPortal", icon: "◎" },
  { href: "/caretaker", label: "caretaker", icon: "☎" },
  { href: "/admin", label: "adminPreview", icon: "⬡" },
];

// Phone bottom bar stays at six — the rest live in the sidebar / overview.
const BOTTOM_NAV = NAV.filter((n) =>
  ["/dashboard", "/dashboard/buildings", "/dashboard/tenants",
   "/dashboard/collections", "/dashboard/leads", "/dashboard/reports"].includes(n.href),
);

const isActive = (pathname: string, href: string) =>
  href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);

/**
 * Manager terminology: the dictionary still says "Tenants" / "Broker
 * workspace"; until those values (or new keys) land in lib/i18n, the shell
 * overrides the two labels it renders. Swap to t("residents") /
 * t("managerWorkspace") when the keys exist.
 */
function useShellLabels() {
  const { lang, t } = useLang();
  const bn = lang === "bn";
  const navLabel = useCallback(
    (key: DictKey) =>
      key === "tenants" ? (bn ? "বাসিন্দা" : "Residents") : t(key),
    [bn, t],
  );
  const workspaceLabel = bn ? "ম্যানেজার ওয়ার্কস্পেস" : "Manager workspace";
  const sectionLabel = (section: Section) =>
    ({
      overview: bn ? "ওভারভিউ" : "Overview",
      manage: bn ? "পরিচালনা" : "Manage",
      grow: bn ? "সম্প্রসারণ" : "Grow",
      account: bn ? "অ্যাকাউন্ট" : "Account",
    })[section];
  return { bn, navLabel, workspaceLabel, sectionLabel };
}

/** Measures the active link inside a nav container so a pill can slide to it. */
function useSlidingPill(activeHref: string | null, deps: unknown[]) {
  const reduced = usePrefersReducedMotion();
  const containerRef = useRef<HTMLElement | null>(null);
  const linkRefs = useRef(new Map<string, HTMLAnchorElement>());
  const [box, setBox] = useState<{
    top: number;
    left: number;
    width: number;
    height: number;
  } | null>(null);

  const measure = useCallback(() => {
    if (!activeHref) {
      setBox(null);
      return;
    }
    const el = linkRefs.current.get(activeHref);
    if (!el) return;
    setBox({
      top: el.offsetTop,
      left: el.offsetLeft,
      width: el.offsetWidth,
      height: el.offsetHeight,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeHref, ...deps]);

  useLayoutEffect(measure, [measure]);
  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(container);
    return () => ro.disconnect();
  }, [measure]);
  useEffect(() => {
    let live = true;
    document.fonts?.ready.then(() => {
      if (live) measure();
    });
    return () => {
      live = false;
    };
  }, [measure]);

  const register = useCallback(
    (href: string) => (el: HTMLAnchorElement | null) => {
      if (el) linkRefs.current.set(href, el);
      else linkRefs.current.delete(href);
    },
    [],
  );

  const pillStyle = box
    ? {
        top: box.top,
        left: box.left,
        width: box.width,
        height: box.height,
        transition: reduced
          ? "none"
          : "top 380ms cubic-bezier(0.22,1,0.36,1), left 380ms cubic-bezier(0.22,1,0.36,1), width 380ms cubic-bezier(0.22,1,0.36,1), height 380ms cubic-bezier(0.22,1,0.36,1)",
      }
    : undefined;

  return { containerRef, register, box, pillStyle };
}

type Badge = { count: number; label: string; className: string };

function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { state, resetSample } = useStore();
  const { lang, t } = useLang();
  const { bn, navLabel, workspaceLabel, sectionLabel } = useShellLabels();
  const session = useSession();
  const router = useRouter();
  const [copied, setCopied] = useState(false);

  const activeSeats = state.seats.filter((s) => s.tenantId).length;
  const vacantSeats = state.seats.length - activeSeats;
  const occupancy = state.seats.length
    ? Math.round((activeSeats / state.seats.length) * 100)
    : 0;
  const pendingPayments = state.payments.filter((p) => p.status === "pending").length;
  const pendingInvites = state.invites.filter((i) => i.status === "submitted").length;
  const thisMonth = monthKey();
  const dueCount = state.bills.filter(
    (b) =>
      b.month === thisMonth &&
      ["due", "overdue", "partial"].includes(billStatus(state, b)),
  ).length;
  const attentionCount = pendingPayments + pendingInvites + dueCount;
  const firstCode = state.buildings.find((b) => b.joinCode)?.joinCode;
  const monthName = new Date().toLocaleDateString(bn ? "bn-BD" : "en-GB", {
    month: "long",
    year: "numeric",
  });

  const badges: Record<string, Badge[]> = {
    "/dashboard/tenants":
      pendingInvites > 0
        ? [{
            count: pendingInvites,
            label: bn ? "অনুমোদনের অপেক্ষায়" : "pending approvals",
            className: "bg-amber-300 text-amber-950",
          }]
        : [],
    "/dashboard/collections": [
      ...(pendingPayments > 0
        ? [{
            count: pendingPayments,
            label: bn ? "পেমেন্ট অনুমোদনের অপেক্ষায়" : "payments to approve",
            className: "bg-mint text-pine",
          }]
        : []),
      ...(dueCount > 0
        ? [{
            count: dueCount,
            label: bn ? "এই মাসে বকেয়া" : "due this month",
            className: "bg-rose-300 text-rose-950",
          }]
        : []),
    ],
    "/dashboard/vacancies":
      vacantSeats > 0
        ? [{
            count: vacantSeats,
            label: bn ? "খালি সিট" : "vacant seats",
            className: "bg-white/15 text-white/80",
          }]
        : [],
  };
  const bottomBadge = (href: string) =>
    (badges[href] ?? []).reduce((sum, b) => sum + b.count, 0);

  const activeNav = NAV.find((n) => isActive(pathname, n.href)) ?? null;
  const activeBottom = BOTTOM_NAV.find((n) => isActive(pathname, n.href)) ?? null;
  const sidebar = useSlidingPill(activeNav?.href ?? null, [pathname, lang, attentionCount]);
  const bottom = useSlidingPill(activeBottom?.href ?? null, [pathname, lang]);

  const logout = () => {
    clearSession();
    router.push("/login");
  };

  const copyCode = async () => {
    if (!firstCode) return;
    try {
      await navigator.clipboard.writeText(firstCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard unavailable — code stays visible to copy by hand */
    }
  };

  const displayName = session?.name || session?.identifier || "";
  const managerName = displayName || state.profile.name;
  const initial = managerName.trim().charAt(0).toUpperCase() || "V";

  return (
    <main
      id="main"
      className="min-h-screen text-ink lg:grid lg:grid-cols-[296px_minmax(0,1fr)] xl:grid-cols-[312px_minmax(0,1fr)]"
    >
      {/* Sidebar — desktop */}
      <aside className="vk-fade-in sticky top-0 hidden h-screen flex-col overflow-hidden bg-pine text-white lg:flex">
        {/* Atmosphere: mint light pooling at the top, deepening downward. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(460px 320px at 15% -8%, rgba(94,226,176,0.22), transparent 65%), radial-gradient(380px 280px at 110% 55%, rgba(11,117,88,0.35), transparent 70%), linear-gradient(180deg, rgba(255,255,255,0.04), transparent 30%, rgba(0,0,0,0.26))",
          }}
        />
        <div className="relative flex min-h-0 flex-1 flex-col px-5 py-6">
          {/* Brand block */}
          <div className="px-1">
            <Logo tone="light" markClassName="h-11 w-11" />
            <p className="mt-2.5 text-[13px] leading-snug text-white/50">
              {bn
                ? "ভাড়া, সিট আর বকেয়া — এক খাতায়।"
                : "Rent, seats and dues — in one ledger."}
            </p>
          </div>

          {/* Manager workspace card */}
          <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.06] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-mint text-base font-bold text-pine"
              >
                {initial}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold leading-tight">
                  {managerName}
                </p>
                <p className="mt-0.5 truncate text-xs text-white/50">
                  {workspaceLabel}
                  {state.buildings[0] ? ` · ${state.buildings[0].name}` : ""}
                </p>
              </div>
              <span
                aria-hidden="true"
                className="ml-auto h-2 w-2 shrink-0 rounded-full bg-mint"
                style={{ animation: "vk-pulse-dot 2.4s ease-in-out infinite" }}
              />
            </div>
            <div className="mt-4 grid grid-cols-3 divide-x divide-white/10 text-center">
              {[
                { value: state.buildings.length, label: t("building") },
                { value: activeSeats, label: t("activeSeats") },
                { value: vacantSeats, label: bn ? "খালি" : "Vacant" },
              ].map((stat) => (
                <div key={stat.label} className="px-1">
                  <p className="vk-num text-lg font-bold leading-none">{stat.value}</p>
                  <p className="mt-1 truncate text-[11px] text-white/45">{stat.label}</p>
                </div>
              ))}
            </div>
            <div
              className="mt-3.5 h-1.5 overflow-hidden rounded-full bg-white/10"
              role="img"
              aria-label={`${occupancy}% ${bn ? "সিট পূর্ণ" : "seats occupied"}`}
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-jade to-mint transition-[width] duration-500"
                style={{ width: `${occupancy}%` }}
              />
            </div>
            {firstCode && (
              <button
                type="button"
                onClick={copyCode}
                title={bn ? "কোড কপি করুন" : "Copy building code"}
                className="mt-3.5 flex w-full items-center justify-between gap-2 rounded-xl border border-dashed border-mint/35 bg-pine/40 px-3 py-2 text-left transition hover:border-mint/70"
              >
                <span className="text-[11px] font-medium text-white/50">
                  {bn ? "বিল্ডিং কোড" : "Building code"}
                </span>
                <span className="vk-num text-sm font-bold tracking-[0.14em] text-mint">
                  {copied ? (bn ? "কপি হয়েছে ✓" : "Copied ✓") : firstCode}
                </span>
              </button>
            )}
          </div>

          <div className="-mr-2 mt-5 min-h-0 flex-1 overflow-y-auto pr-2">
            <nav
              ref={(el) => {
                sidebar.containerRef.current = el;
              }}
              aria-label="Dashboard"
              className="relative space-y-1 text-sm font-medium"
            >
              {sidebar.box && (
                <span
                  aria-hidden="true"
                  className="absolute rounded-2xl border border-mint/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_12px_28px_-10px_rgba(0,0,0,0.65),0_0_0_1px_rgba(94,226,176,0.08)]"
                  style={{
                    ...sidebar.pillStyle,
                    background:
                      "linear-gradient(90deg, rgba(94,226,176,0.24), rgba(94,226,176,0.10) 55%, rgba(255,255,255,0.07))",
                  }}
                >
                  <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-full bg-mint shadow-[0_0_10px_rgba(94,226,176,0.8)]" />
                </span>
              )}
              {NAV.map((item, i) => {
                const active = isActive(pathname, item.href);
                const itemBadges = badges[item.href] ?? [];
                return (
                  <div key={item.href}>
                    {(i === 0 || NAV[i - 1].section !== item.section) && (
                      <p
                        aria-hidden="true"
                        className={`px-4 pb-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-white/35 ${
                          i === 0 ? "pt-1" : "pt-5"
                        }`}
                      >
                        {sectionLabel(item.section)}
                      </p>
                    )}
                    <Link
                      ref={sidebar.register(item.href)}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`relative z-10 flex items-center gap-3 rounded-2xl px-3 py-2 ${
                        active
                          ? "font-semibold text-white"
                          : "text-white/55 transition hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[15px] transition ${
                          active
                            ? "bg-mint font-bold text-pine shadow-[0_6px_16px_-6px_rgba(94,226,176,0.9)]"
                            : "bg-white/[0.06] text-white/45"
                        }`}
                      >
                        {item.icon}
                      </span>
                      <span className="min-w-0 flex-1 truncate">
                        {navLabel(item.label)}
                      </span>
                      {itemBadges.map((badge) => (
                        <span
                          key={badge.label}
                          title={`${badge.count} ${badge.label}`}
                          className={`vk-num shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold leading-4 ${badge.className}`}
                        >
                          {badge.count}
                          <span className="sr-only"> {badge.label}</span>
                        </span>
                      ))}
                      {active && itemBadges.length === 0 && (
                        <span aria-hidden="true" className="shrink-0 text-mint">
                          ›
                        </span>
                      )}
                    </Link>
                  </div>
                );
              })}
            </nav>

            <p
              aria-hidden="true"
              className="px-4 pb-1.5 pt-6 text-[11px] font-bold uppercase tracking-[0.18em] text-white/35"
            >
              {bn ? "পোর্টাল" : "Portals"}
            </p>
            <nav aria-label="More" className="space-y-1 text-sm font-medium">
              {EXTRA_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-3 rounded-2xl px-3 py-2 text-white/55 transition hover:bg-white/5 hover:text-white"
                >
                  <span
                    aria-hidden="true"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-[15px] text-white/45"
                  >
                    {item.icon}
                  </span>
                  {t(item.label)}
                </Link>
              ))}
            </nav>
          </div>

          <div className="mt-5 space-y-2.5">
            <div className="vk-panel-dark p-4 text-sm">
              <p className="flex items-center gap-2 font-semibold">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full bg-mint"
                  style={{ animation: "vk-pulse-dot 2.4s ease-in-out infinite" }}
                />
                {t("freePilot")}
              </p>
              <p className="mt-1.5 leading-relaxed text-white/55">
                {activeSeats} {t("activeSeats")} ·{" "}
                <span className="vk-num font-semibold text-mint">
                  {taka(activeSeats * 5)}
                </span>
                {t("perMonthAfterPilot")}
              </p>
            </div>
            {session ? (
              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm">
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-sm font-bold text-mint"
                >
                  {initial}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs text-white/45">{t("loggedInAs")}</p>
                  <p className="truncate font-semibold leading-tight">{displayName}</p>
                </div>
                <button
                  type="button"
                  className="shrink-0 rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold text-mint transition hover:border-mint hover:text-white"
                  onClick={logout}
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
                if (confirm(t("resetConfirm"))) resetSample();
              }}
              className="w-full rounded-xl px-4 py-1.5 text-left text-xs font-medium text-white/40 transition hover:bg-white/5 hover:text-white"
            >
              {t("resetSample")}
            </button>
          </div>
        </div>
      </aside>

      {/* Main column — subtle ledger ground behind every page */}
      <section
        className="min-w-0 pb-32 lg:pb-0"
        style={{
          background:
            "radial-gradient(720px 340px at 12% -60px, rgba(94,226,176,0.14), transparent 65%), radial-gradient(560px 320px at 105% 0, rgba(11,117,88,0.08), transparent 65%), repeating-linear-gradient(180deg, transparent, transparent 55px, rgba(12,43,38,0.025) 55px, rgba(12,43,38,0.025) 56px)",
        }}
      >
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-line/70 bg-white/80 px-5 py-3 shadow-[0_8px_24px_-18px_rgba(12,43,38,0.45)] backdrop-blur-md sm:px-8">
          <div className="flex min-w-0 items-center gap-3 lg:hidden">
            <Logo markClassName="h-9 w-9" />
            {attentionCount > 0 && (
              <Link
                href="/dashboard/collections"
                className="vk-num shrink-0 rounded-full bg-warnwash px-2.5 py-1 text-xs font-bold text-warnink"
                aria-label={`${attentionCount} ${bn ? "বিষয়ে নজর দরকার" : "items need attention"}`}
              >
                ● {attentionCount}
              </Link>
            )}
          </div>
          <div className="hidden min-w-0 lg:block">
            <p className="truncate font-display text-[22px] font-semibold leading-tight tracking-[-0.01em] text-pine">
              {activeNav ? navLabel(activeNav.label) : navLabel("overview")}
            </p>
            <p className="mt-0.5 truncate text-xs font-medium text-muted">
              {monthName} · {state.buildings.length} {t("building")} ·{" "}
              {activeSeats} {t("activeSeats")}
              {dueCount > 0 && (
                <span className="font-semibold text-dangerink">
                  {" "}· {dueCount} {bn ? "বকেয়া" : "due"}
                </span>
              )}
            </p>
          </div>

          {/* Quick search entry — residents is where managers look people up */}
          <Link
            href="/dashboard/tenants"
            className="ml-2 hidden min-w-0 flex-1 max-w-xs items-center gap-2.5 rounded-full border border-line bg-mist/80 px-4 py-2 text-sm text-muted transition hover:border-jade hover:bg-white hover:text-pine xl:flex"
          >
            <span aria-hidden="true" className="text-base leading-none">⌕</span>
            <span className="truncate">
              {bn ? "বাসিন্দা খুঁজুন…" : "Search residents…"}
            </span>
            <span
              aria-hidden="true"
              className="ml-auto shrink-0 rounded-md border border-line bg-white px-1.5 py-0.5 text-[10px] font-semibold text-muted"
            >
              {state.tenants.filter((x) => x.status !== "left").length}
            </span>
          </Link>

          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
            {firstCode && (
              <button
                type="button"
                onClick={copyCode}
                title={bn ? "বিল্ডিং কোড কপি করুন" : "Copy building code"}
                className="vk-num hidden items-center gap-1.5 rounded-full border border-dashed border-jade/50 bg-mist px-3 py-2 text-xs font-bold tracking-[0.12em] text-pine transition hover:border-jade md:inline-flex"
              >
                <span aria-hidden="true" className="text-jade">⌗</span>
                {copied ? (bn ? "কপি হয়েছে ✓" : "Copied ✓") : firstCode}
              </button>
            )}
            <LangToggle />
            <Link
              href="/"
              className="hidden rounded-full border border-line bg-white/70 px-4 py-2 text-sm font-semibold text-pine transition hover:border-jade hover:text-jade sm:inline-flex"
            >
              {t("viewSite")}
            </Link>
            {session ? (
              <OriginPopover
                origin="top-right"
                ariaLabel={t("loggedInAs")}
                triggerClassName="flex items-center gap-2.5 rounded-full border border-line bg-white py-1 pl-1 pr-3 shadow-card transition hover:border-jade"
                trigger={
                  <>
                    <span
                      aria-hidden="true"
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-pine text-sm font-bold text-mint"
                    >
                      {initial}
                    </span>
                    <span className="hidden max-w-32 truncate text-sm font-semibold text-pine md:block">
                      {displayName}
                    </span>
                    <span aria-hidden="true" className="text-xs text-muted">
                      ▾
                    </span>
                  </>
                }
              >
                {(close) => (
                  <div className="w-60">
                    <div className="px-3 pb-2.5 pt-2">
                      <p className="text-xs font-medium text-muted">
                        {t("loggedInAs")}
                      </p>
                      <p className="mt-0.5 truncate font-semibold text-pine">
                        {displayName}
                      </p>
                      {session.name && session.identifier !== session.name && (
                        <p className="truncate text-xs text-muted">
                          {session.identifier}
                        </p>
                      )}
                      <p className="mt-1.5 text-xs text-muted">
                        {workspaceLabel} · {state.buildings.length}{" "}
                        {t("building")} · {activeSeats} {t("activeSeats")}
                      </p>
                    </div>
                    <div className="border-t border-line pt-1.5">
                      <Link
                        href="/dashboard/settings"
                        onClick={close}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-pine transition hover:bg-mist"
                      >
                        <span aria-hidden="true" className="w-4 text-center text-jade">
                          ⚙
                        </span>
                        {t("settings")}
                      </Link>
                      <Link
                        href="/"
                        onClick={close}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-pine transition hover:bg-mist"
                      >
                        <span aria-hidden="true" className="w-4 text-center text-jade">
                          ⌂
                        </span>
                        {t("viewSite")}
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          close();
                          logout();
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-semibold text-dangerink transition hover:bg-dangerwash"
                      >
                        <span aria-hidden="true" className="w-4 text-center">
                          ⏻
                        </span>
                        {t("logout")}
                      </button>
                    </div>
                  </div>
                )}
              </OriginPopover>
            ) : (
              <Link
                href="/login"
                className="inline-flex vk-btn vk-btn-primary vk-btn-sm"
              >
                {t("login")}
              </Link>
            )}
          </div>
        </header>

        {/* Keyed by route: each page settles in with a quiet fade-up. */}
        <div key={pathname} className="vk-fade-up">
          {children}
        </div>

        <footer className="mx-auto w-full max-w-6xl px-5 pb-8 sm:px-8">
          <p className="border-t border-line pt-4 text-xs text-muted">
            {t("localMode")}
          </p>
        </footer>
      </section>

      {/* Bottom nav — phone, floating bar with sliding pine pill + badges */}
      <nav
        ref={(el) => {
          bottom.containerRef.current = el;
        }}
        aria-label="Dashboard"
        className="fixed inset-x-3 bottom-3 z-40 overflow-hidden rounded-[1.6rem] border border-line/80 bg-white/90 shadow-[0_18px_40px_-16px_rgba(12,43,38,0.45)] backdrop-blur-md lg:hidden"
        style={{ marginBottom: "env(safe-area-inset-bottom)" }}
      >
        {bottom.box && (
          <span
            aria-hidden="true"
            className="absolute rounded-3xl shadow-[0_10px_22px_-10px_rgba(12,43,38,0.7)]"
            style={{
              ...bottom.pillStyle,
              top: (bottom.box?.top ?? 0) + 5,
              left: (bottom.box?.left ?? 0) + 5,
              width: Math.max((bottom.box?.width ?? 0) - 10, 0),
              height: Math.max((bottom.box?.height ?? 0) - 10, 0),
              background: "linear-gradient(160deg, #11453c, #0c2b26 70%)",
            }}
          />
        )}
        <div className="relative grid grid-cols-6">
          {BOTTOM_NAV.map((item) => {
            const active = isActive(pathname, item.href);
            const count = bottomBadge(item.href);
            return (
              <Link
                key={item.href}
                ref={bottom.register(item.href)}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative z-10 flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 px-0.5 py-2.5 text-[11px] font-semibold transition-colors sm:text-xs ${
                  active ? "text-white" : "text-muted"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`text-base leading-none transition-transform duration-300 ${
                    active ? "-translate-y-px scale-110 text-mint" : ""
                  }`}
                >
                  {item.icon}
                </span>
                <span className="max-w-full truncate">{navLabel(item.label)}</span>
                {count > 0 && (
                  <span
                    className="vk-num absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-bold leading-none text-amber-950"
                    aria-label={`${count} ${bn ? "বিষয়ে নজর দরকার" : "need attention"}`}
                  >
                    {count}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </nav>
      <InstallPrompt />
    </main>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <Shell>{children}</Shell>;
}
