"use client";

/**
 * Manager dashboard shell — deep-pine sidebar with a sliding active pill,
 * frosted topbar with language toggle + origin-aware account popover,
 * and a phone bottom bar with its own sliding indicator.
 * All routes/session/logout behaviour preserved from the previous shell.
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
import { taka, useStore } from "@/lib/store";
import { LangToggle, useLang, type DictKey } from "@/lib/i18n";
import { clearSession, useSession } from "@/lib/session";

const NAV: { href: string; label: DictKey; icon: string }[] = [
  { href: "/dashboard", label: "overview", icon: "◈" },
  { href: "/dashboard/buildings", label: "buildings", icon: "▦" },
  { href: "/dashboard/tenants", label: "tenants", icon: "◉" },
  { href: "/dashboard/collections", label: "collections", icon: "৳" },
  { href: "/dashboard/vacancies", label: "vacancies", icon: "◇" },
  { href: "/dashboard/leads", label: "leads", icon: "✦" },
  { href: "/dashboard/expenses", label: "expenses", icon: "▣" },
  { href: "/dashboard/reports", label: "reports", icon: "▤" },
  { href: "/dashboard/pilot", label: "pilotKit", icon: "✈" },
  { href: "/dashboard/settings", label: "settings", icon: "⚙" },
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
  const navLabel = useCallback(
    (key: DictKey) =>
      key === "tenants" ? (lang === "bn" ? "বাসিন্দা" : "Residents") : t(key),
    [lang, t],
  );
  const workspaceLabel =
    lang === "bn" ? "ম্যানেজার ওয়ার্কস্পেস" : "Manager workspace";
  return { navLabel, workspaceLabel };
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

function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { state, resetSample } = useStore();
  const { t } = useLang();
  const { navLabel, workspaceLabel } = useShellLabels();
  const session = useSession();
  const router = useRouter();
  const activeSeats = state.seats.filter((s) => s.tenantId).length;

  const activeNav = NAV.find((n) => isActive(pathname, n.href)) ?? null;
  const activeBottom = BOTTOM_NAV.find((n) => isActive(pathname, n.href)) ?? null;
  const sidebar = useSlidingPill(activeNav?.href ?? null, [pathname]);
  const bottom = useSlidingPill(activeBottom?.href ?? null, [pathname]);

  const logout = () => {
    clearSession();
    router.push("/login");
  };

  const displayName = session?.name || session?.identifier || "";
  const initial = displayName.trim().charAt(0).toUpperCase() || "V";

  return (
    <main
      id="main"
      className="min-h-screen text-ink lg:grid lg:grid-cols-[264px_1fr]"
    >
      {/* Sidebar — desktop */}
      <aside className="vk-fade-in sticky top-0 hidden h-screen flex-col overflow-hidden bg-pine text-white lg:flex">
        {/* Atmosphere: mint light pooling at the top, deepening downward. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(420px 300px at 20% -8%, rgba(94,226,176,0.18), transparent 65%), linear-gradient(180deg, rgba(255,255,255,0.03), transparent 30%, rgba(0,0,0,0.22))",
          }}
        />
        <div className="relative flex min-h-0 flex-1 flex-col px-5 py-7">
          <div className="px-1">
            <Logo tone="light" markClassName="h-10 w-10" />
            <p className="mt-4 text-sm leading-relaxed text-white/55">
              <span className="font-semibold text-white/85">{workspaceLabel}</span>
              <br />
              {state.buildings.length} {t("building")} · {activeSeats}{" "}
              {t("activeSeats")}
            </p>
          </div>

          <div className="-mr-2 mt-8 min-h-0 flex-1 overflow-y-auto pr-2">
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
                  className="absolute rounded-xl border border-white/10 bg-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_10px_24px_-12px_rgba(0,0,0,0.6)]"
                  style={sidebar.pillStyle}
                >
                  <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-mint" />
                </span>
              )}
              {NAV.map((item) => {
                const active = isActive(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    ref={sidebar.register(item.href)}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`relative z-10 flex items-center gap-3 rounded-xl px-4 py-2.5 ${
                      active
                        ? "text-white"
                        : "text-white/55 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <span
                      className={`w-4 text-center transition-colors ${
                        active ? "text-mint" : "text-white/40"
                      }`}
                    >
                      {item.icon}
                    </span>
                    {navLabel(item.label)}
                  </Link>
                );
              })}
            </nav>

            <div className="mx-4 my-5 border-t border-white/10" aria-hidden="true" />

            <nav aria-label="More" className="space-y-1 text-sm font-medium">
              {EXTRA_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-white/55 transition hover:bg-white/5 hover:text-white"
                >
                  <span className="w-4 text-center text-white/40">{item.icon}</span>
                  {t(item.label)}
                </Link>
              ))}
            </nav>
          </div>

          <div className="mt-6 space-y-3">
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
              <div className="vk-panel-dark p-4 text-sm">
                <p className="text-white/55">{t("loggedInAs")}</p>
                <p className="mt-0.5 truncate font-semibold">{displayName}</p>
                <button
                  type="button"
                  className="mt-2 text-xs font-semibold text-mint transition hover:text-white"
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
              className="w-full rounded-xl px-4 py-2 text-left text-xs font-medium text-white/45 transition hover:bg-white/5 hover:text-white"
            >
              {t("resetSample")}
            </button>
          </div>
        </div>
      </aside>

      {/* Main column */}
      <section className="min-w-0 pb-28 lg:pb-0">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-line/70 bg-white/75 px-5 py-3.5 backdrop-blur-md sm:px-8">
          <div className="lg:hidden">
            <Logo markClassName="h-9 w-9" />
          </div>
          <p className="hidden font-display text-xl font-semibold tracking-[-0.01em] text-pine lg:block">
            {activeNav ? navLabel(activeNav.label) : navLabel("overview")}
          </p>
          <div className="flex items-center gap-2.5 sm:gap-3">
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

      {/* Bottom nav — phone, with sliding active pill */}
      <nav
        ref={(el) => {
          bottom.containerRef.current = el;
        }}
        aria-label="Dashboard"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line/80 bg-white/90 backdrop-blur-md lg:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        {bottom.box && (
          <span
            aria-hidden="true"
            className="absolute vk-panel-mist"
            style={{
              ...bottom.pillStyle,
              top: (bottom.box?.top ?? 0) + 5,
              left: (bottom.box?.left ?? 0) + 6,
              width: Math.max((bottom.box?.width ?? 0) - 12, 0),
              height: Math.max((bottom.box?.height ?? 0) - 10, 0),
            }}
          />
        )}
        <div className="relative grid grid-cols-6">
          {BOTTOM_NAV.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                ref={bottom.register(item.href)}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative z-10 flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 px-0.5 py-2.5 text-[11px] font-semibold transition-colors sm:text-xs ${
                  active ? "text-jade" : "text-muted"
                }`}
              >
                <span
                  className={`text-base leading-none transition-transform duration-300 ${
                    active ? "-translate-y-px scale-110" : ""
                  }`}
                >
                  {item.icon}
                </span>
                <span className="max-w-full truncate">{navLabel(item.label)}</span>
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
