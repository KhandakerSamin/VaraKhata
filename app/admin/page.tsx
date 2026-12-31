"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import Logo from "@/components/Logo";
import { LangToggle, useLang, type DictKey } from "@/lib/i18n";
import { taka, useStore, type BrokerStatus } from "@/lib/store";

const STATUS_PILL: Record<BrokerStatus, string> = {
  trial: "bg-warnwash text-warnink",
  active: "bg-mist text-pine",
  suspended: "bg-dangerwash text-dangerink",
};
const STATUS_KEY: Record<BrokerStatus, DictKey> = {
  trial: "trial",
  active: "active",
  suspended: "suspended",
};

interface LiveManager {
  id: string; name: string; area: string; phone: string;
  buildings: number; tenants: number; seats: number;
  status: BrokerStatus; joined: string;
  subscription?: { status: string; pricePerSeat: number; trialEndsAt?: string; monthlyBill: number };
}

export default function AdminPage() {
  const { state, setBrokerStatus } = useStore();
  const { t, lang } = useLang();
  const bn = lang === "bn";
  // Live mode: real managers from the DB (Super Admin session required).
  // Demo mode: sample accounts below, unchanged.
  const [live, setLive] = useState<null | { managers?: LiveManager[]; error?: string }>(null);
  const loadLive = useCallback(async () => {
    try {
      const health = await fetch("/api/health").then((r) => r.json()).catch(() => null);
      if (health?.mode !== "live") return;
      const res = await fetch("/api/admin/managers");
      const data = await res.json().catch(() => ({}));
      setLive(res.ok ? { managers: data.managers } : { error: data.error || "Super Admin login required." });
    } catch { /* demo fallback */ }
  }, []);
  useEffect(() => { loadLive(); }, [loadLive]);
  const setLiveStatus = async (id: string, status: BrokerStatus) => {
    setLive((cur) => cur?.managers
      ? { managers: cur.managers.map((m) => m.id === id ? { ...m, status } : m) } : cur);
    await fetch("/api/admin/managers", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ brokerId: id, status }),
    }).catch(() => null);
    loadLive();
  };

  const currentSeats = state.seats.filter((s) => s.tenantId).length;
  const currentTenants = state.tenants.filter(
    (x) => x.status !== "left",
  ).length;

  const rows = live?.managers
    ? live.managers.map((m) => ({ ...m, current: false }))
    : [
        {
          id: "current",
          name: t("youCurrent"),
          area: state.buildings[0]?.area ?? "—",
          buildings: state.buildings.length,
          tenants: currentTenants,
          seats: currentSeats,
          status: "trial" as BrokerStatus,
          current: true,
        },
        ...state.brokers.map((b) => ({ ...b, current: false })),
      ];

  const totalTenants = rows.reduce((s, r) => s + r.tenants, 0);
  const totalSeats = rows.reduce((s, r) => s + r.seats, 0);
  const stats = [
    { label: t("brokers"), value: String(rows.length) },
    { label: t("platformTenants"), value: String(totalTenants) },
    { label: t("activeSeats"), value: String(totalSeats) },
    { label: t("monthlyRevenue"), value: taka(totalSeats * 5) },
  ];

  return (
    <main id="main" className="min-h-screen bg-ground text-ink">
      <header className="bg-pine text-white">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-5 sm:px-8">
          <Logo tone="light" markClassName="h-10 w-10" />
          <div className="flex items-center gap-3">
            <LangToggle dark />
            <Link
              href="/dashboard"
              className="rounded-full border border-white/25 px-4 py-2 text-sm font-semibold transition hover:bg-white/10"
            >
              {t("openDashboard")}
            </Link>
          </div>
        </div>
      </header>

      <section className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
        <p className="vk-eyebrow">
          VaraKhata Platform
        </p>
        <h1 className="mt-3 vk-h-page">
          {t("adminTitle")}
        </h1>
        <p className="mt-2 max-w-2xl leading-relaxed text-muted">
          {live?.managers
            ? (bn ? "সব ব্যবস্থাপকের আসল তথ্য database থেকে।" : "Real manager accounts from the database.")
            : t("previewOnly")}
        </p>
        {live?.error && (
          <p role="alert" className="mt-4 rounded-2xl bg-warnwash px-4 py-3 text-sm font-medium text-warnink">
            {bn ? "Database চালু আছে, কিন্তু Super Admin login লাগবে। " : "Database is live, but a Super Admin login is required. "}
            <Link href="/login" className="font-semibold underline">{bn ? "Login করুন" : "Log in"}</Link>
          </p>
        )}

        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <article
              key={stat.label}
              className="vk-card p-5"
            >
              <p className="text-sm text-muted">{stat.label}</p>
              <p className="mt-2 text-3xl font-bold tracking-tight text-pine">
                {stat.value}
              </p>
            </article>
          ))}
        </div>

        <div className="mt-6 overflow-hidden vk-card">
          <div className="border-b border-line px-6 py-5">
            <h2 className="vk-h-section">
              {t("brokers")}
            </h2>
          </div>
          <div className="divide-y divide-line">
            {rows.map((row) => (
              <div
                key={row.id}
                className="flex flex-wrap items-center gap-3 px-6 py-4 text-sm"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-pine">{row.name}</p>
                  <p className="truncate text-muted">
                    {t("area")}: {row.area} · {row.buildings} {t("building")}{" "}
                    · {row.tenants} {t("tenants")} · {row.seats} {t("seats")}
                  </p>
                </div>
                <span className="font-semibold text-pine">
                  {taka((row as LiveManager).subscription?.monthlyBill ?? row.seats * 5)}
                  <span className="font-normal text-muted">
                    {" "}
                    · {t("monthlyBill")}
                  </span>
                </span>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS_PILL[row.status]}`}
                >
                  {t(STATUS_KEY[row.status])}
                </span>
                {!row.current &&
                  (row.status === "suspended" ? (
                    <button
                      type="button"
                      onClick={() => live?.managers ? setLiveStatus(row.id, "active") : setBrokerStatus(row.id, "active")}
                      className="vk-btn vk-btn-jade vk-btn-sm"
                    >
                      {t("activate")}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => live?.managers ? setLiveStatus(row.id, "suspended") : setBrokerStatus(row.id, "suspended")}
                      className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-muted transition hover:border-red-300 hover:text-red-700"
                    >
                      {t("suspend")}
                    </button>
                  ))}
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
