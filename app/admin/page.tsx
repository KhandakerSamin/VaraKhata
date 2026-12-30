"use client";

import Link from "next/link";
import Logo from "@/components/Logo";
import { LangToggle, useLang, type DictKey } from "@/lib/i18n";
import { taka, useStore, type BrokerStatus } from "@/lib/store";

const STATUS_PILL: Record<BrokerStatus, string> = {
  trial: "bg-[#F7ECD2] text-[#7A5A12]",
  active: "bg-mist text-pine",
  suspended: "bg-[#FBE9E7] text-[#93302A]",
};
const STATUS_KEY: Record<BrokerStatus, DictKey> = {
  trial: "trial",
  active: "active",
  suspended: "suspended",
};

export default function AdminPage() {
  const { state, setBrokerStatus } = useStore();
  const { t } = useLang();

  const currentSeats = state.seats.filter((s) => s.tenantId).length;
  const currentTenants = state.tenants.filter(
    (x) => x.status !== "left",
  ).length;

  const rows = [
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
    <main id="main" className="min-h-screen bg-stone text-ink">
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
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-jade">
          VaraKhata Platform
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-[-0.02em] text-pine">
          {t("adminTitle")}
        </h1>
        <p className="mt-2 max-w-2xl leading-relaxed text-muted">
          {t("previewOnly")}
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <article
              key={stat.label}
              className="rounded-2xl border border-line bg-white p-5"
            >
              <p className="text-sm text-muted">{stat.label}</p>
              <p className="mt-2 text-3xl font-bold tracking-tight text-pine">
                {stat.value}
              </p>
            </article>
          ))}
        </div>

        <div className="mt-6 overflow-hidden rounded-3xl border border-line bg-white">
          <div className="border-b border-line px-6 py-5">
            <h2 className="font-display text-2xl font-semibold text-pine">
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
                  {taka(row.seats * 5)}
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
                      onClick={() => setBrokerStatus(row.id, "active")}
                      className="rounded-full bg-jade px-4 py-2 text-sm font-semibold text-white transition hover:bg-pine"
                    >
                      {t("activate")}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setBrokerStatus(row.id, "suspended")}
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
