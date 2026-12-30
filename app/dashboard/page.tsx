"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  BulkRemindModal,
  PaymentModal,
  ReceiptModal,
  RemindButton,
  StatusPill,
  btnPrimary,
} from "@/components/ui";
import dynamic from "next/dynamic";
import { AnimatedNumber } from "@/components/motion";

const AnnouncementComposer = dynamic(
  () => import("@/components/Announcements").then((m) => m.AnnouncementComposer),
  { ssr: false },
);
import { useLang } from "@/lib/i18n";
import {
  billPaid,
  billStatus,
  billTotal,
  monthKey,
  monthLabel,
  seatLocation,
  taka,
  useStore,
  type Bill,
  type Payment,
} from "@/lib/store";

export default function OverviewPage() {
  const { state, setPaymentStatus, resolveComplaint, dismissOnboarding } =
    useStore();
  const month = monthKey();
  const [payBill, setPayBill] = useState<Bill | null>(null);
  const [bulkRemind, setBulkRemind] = useState(false);
  const [receipt, setReceipt] = useState<Payment | null>(null);
  const { t } = useLang();

  const bills = useMemo(
    () => state.bills.filter((b) => b.month === month),
    [state.bills, month],
  );
  const collected = bills.reduce((s, b) => s + billPaid(state, b.id), 0);
  const expected = bills.reduce((s, b) => s + billTotal(b), 0);
  const dueBills = bills.filter((b) => billStatus(state, b) !== "paid");
  const overdue = bills.filter((b) => billStatus(state, b) === "overdue");
  const vacant = state.seats.filter((s) => !s.tenantId);
  const pending = state.payments.filter((p) => p.status === "pending");
  const openComplaints = state.complaints.filter((c) => c.status === "open");
  const pct = expected ? Math.round((collected / expected) * 100) : 0;

  const onboardingSteps = [
    {
      label: t("stepBuilding"),
      done: state.buildings.length > 0,
      href: "/dashboard/buildings",
    },
    {
      label: t("stepRooms"),
      done: state.rooms.length > 0 && state.seats.length > 0,
      href: "/dashboard/buildings",
    },
    {
      label: t("stepTenant"),
      done: state.tenants.length > 0,
      href: "/dashboard/tenants",
    },
    {
      label: t("stepBills"),
      done: bills.length > 0,
      href: "/dashboard/collections",
    },
    {
      label: t("stepInvite"),
      done: state.invites.length > 0,
      href: "/dashboard/tenants",
    },
  ];
  const onboardingDone = onboardingSteps.filter((s) => s.done).length;
  const onboardingComplete = onboardingDone === onboardingSteps.length;

  const stats = [
    {
      label: t("collectedMonth"),
      amount: collected,
      money: true,
      note: `${taka(expected)} ${t("ofExpected")}`,
    },
    {
      label: t("stillDue"),
      amount: dueBills.length,
      money: false,
      note: `${taka(expected - collected)} ${t("outstanding")}`,
    },
    {
      label: t("overdue"),
      amount: overdue.length,
      money: false,
      note: t("pastDeadline"),
    },
    {
      label: t("vacantSeats"),
      amount: vacant.length,
      money: false,
      note: `${state.seats.length} ${t("totalSeats")}`,
    },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-jade">
            {monthLabel(month)}
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-[-0.02em] text-pine">
            {t("collections")}
          </h1>
          <p className="mt-2 text-muted">
            {state.buildings.map((b) => `${b.name}, ${b.area}`).join(" · ")}
          </p>
        </div>
        <Link href="/dashboard/collections" className={btnPrimary}>
          {t("openCollections")}
        </Link>
      </div>

      {/* Onboarding checklist — shown until dismissed */}
      {!state.onboardingDismissed && (
        <section className="mt-8 overflow-hidden rounded-3xl border border-line bg-white">
          <div className="flex flex-wrap items-start justify-between gap-3 px-6 pt-6">
            <div className="min-w-0">
              <h2 className="font-display text-2xl font-semibold text-pine">
                {t("onboardingTitle")}
              </h2>
              <p className="mt-1 text-sm text-muted">
                {onboardingComplete
                  ? `${t("doneWord")} · ${onboardingDone}/${onboardingSteps.length}`
                  : t("onboardingNote")}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-mist px-3 py-1 text-xs font-semibold text-pine">
                {onboardingDone}/{onboardingSteps.length}
              </span>
              <button
                type="button"
                onClick={dismissOnboarding}
                className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-muted transition hover:border-jade hover:text-pine"
              >
                {t("dismissChecklist")}
              </button>
            </div>
          </div>
          <div className="px-6 pt-4">
            <div
              className="h-2.5 overflow-hidden rounded-full bg-mist"
              role="progressbar"
              aria-valuenow={onboardingDone}
              aria-valuemin={0}
              aria-valuemax={onboardingSteps.length}
              aria-label={t("onboardingTitle")}
            >
              <div
                className="h-full rounded-full bg-jade transition-all duration-1000 ease-out"
                style={{
                  width: `${(onboardingDone / onboardingSteps.length) * 100}%`,
                }}
              />
            </div>
          </div>
          <ol className="divide-y divide-line px-2 py-2">
            {onboardingSteps.map((step, i) => (
              <li key={step.label}>
                <Link
                  href={step.href}
                  className="flex items-center gap-3 rounded-2xl px-4 py-3.5 text-sm transition hover:bg-mist/60"
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      step.done
                        ? "bg-jade text-white"
                        : "border border-line bg-mist text-pine"
                    }`}
                  >
                    {step.done ? "✓" : i + 1}
                  </span>
                  <span
                    className={`min-w-0 flex-1 font-semibold ${
                      step.done ? "text-muted line-through decoration-jade/60" : "text-pine"
                    }`}
                  >
                    {step.label}
                  </span>
                  {step.done ? (
                    <span className="shrink-0 rounded-full bg-mist px-3 py-1 text-xs font-semibold text-jade">
                      {t("doneWord")}
                    </span>
                  ) : (
                    <span aria-hidden="true" className="shrink-0 font-semibold text-jade">
                      →
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <article
            key={stat.label}
            className="vk-card vk-fade-up p-5"
          >
            <p className="text-sm text-muted">{stat.label}</p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-pine">
              <AnimatedNumber value={stat.amount} format={stat.money ? (n) => taka(Math.round(n)) : undefined} />
            </p>
            <p className="mt-1.5 text-sm text-muted">{stat.note}</p>
          </article>
        ))}
      </div>

      {/* Collection progress */}
      <div className="mt-6 rounded-3xl border border-line bg-white p-6">
        <div className="flex items-center justify-between text-sm">
          <p className="font-semibold text-pine">{t("monthProgress")}</p>
          <span className="rounded-full bg-mist px-3 py-1 text-xs font-semibold text-pine">
            {pct}% {t("collected")}
          </span>
        </div>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-stone">
          <div
            className="h-full rounded-full bg-jade transition-all duration-1000 ease-out"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Pending TrxID approvals */}
      {pending.length > 0 && (
        <div className="mt-6 overflow-hidden rounded-3xl border border-line bg-white">
          <div className="border-b border-line px-6 py-5">
            <h2 className="font-display text-2xl font-semibold text-pine">
              {t("waitingApproval")}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {t("waitingApprovalNote")}
            </p>
          </div>
          <div className="divide-y divide-line">
            {pending.map((p) => {
              const bill = state.bills.find((b) => b.id === p.billId);
              const tenant =
                bill && state.tenants.find((t) => t.id === bill.tenantId);
              return (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center gap-3 px-6 py-4 text-sm"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-pine">
                      {tenant?.name} · {taka(p.amount)}
                    </p>
                    <p className="text-muted">
                      {bill ? seatLocation(state, bill.seatId) : ""} ·{" "}
                      {p.method === "bkash" ? "bKash" : p.method}
                      {p.trxId ? ` · TrxID ${p.trxId}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentStatus(p.id, "approved");
                      setReceipt({ ...p, status: "approved" });
                    }}
                    className="rounded-full bg-jade px-4 py-2 text-sm font-semibold text-white transition hover:bg-pine"
                  >
                    {t("approve")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentStatus(p.id, "rejected")}
                    className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-muted transition hover:border-red-300 hover:text-red-700"
                  >
                    {t("reject")}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Due list */}
      <div className="mt-6 overflow-hidden rounded-3xl border border-line bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-5">
          <div>
            <h2 className="font-display text-2xl font-semibold text-pine">
              {t("dueList")}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {dueBills.length} {t("tenantsToCollect")}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {dueBills.length > 0 && (
              <button
                type="button"
                onClick={() => setBulkRemind(true)}
                className="rounded-full border border-[#BFE6D2] bg-[#EAF7F0] px-4 py-2 text-sm font-semibold text-[#0B7558] transition hover:border-jade"
              >
                {t("remindAll")}
              </button>
            )}
            <Link
              href="/dashboard/collections"
              className="text-sm font-semibold text-jade hover:text-pine"
            >
              {t("seeAllBills")}
            </Link>
          </div>
        </div>
        {dueBills.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-muted">
            {t("everyonePaid")}
          </p>
        ) : (
          <div className="divide-y divide-line">
            {dueBills.slice(0, 10).map((bill) => {
              const tenant = state.tenants.find((t) => t.id === bill.tenantId);
              const due = billTotal(bill) - billPaid(state, bill.id);
              return (
                <div
                  key={bill.id}
                  className="flex flex-wrap items-center gap-3 px-6 py-4 text-sm"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-pine">{tenant?.name}</p>
                    <p className="truncate text-muted">
                      {seatLocation(state, bill.seatId)} · {tenant?.phone}
                    </p>
                  </div>
                  <span className="font-semibold text-pine">
                    {taka(Math.max(due, 0))} {t("due")}
                  </span>
                  <StatusPill status={billStatus(state, bill)} />
                  <RemindButton bill={bill} />
                  <button
                    type="button"
                    onClick={() => setPayBill(bill)}
                    className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-pine transition hover:border-jade hover:text-jade"
                  >
                    {t("recordPayment")}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Complaints */}
      {openComplaints.length > 0 && (
        <div className="mt-6 overflow-hidden rounded-3xl border border-line bg-white">
          <div className="border-b border-line px-6 py-5">
            <h2 className="font-display text-2xl font-semibold text-pine">
              {t("openComplaints")}
            </h2>
          </div>
          <div className="divide-y divide-line">
            {openComplaints.map((c) => {
              const tenant = state.tenants.find((t) => t.id === c.tenantId);
              return (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center gap-3 px-6 py-4 text-sm"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-ink">{c.text}</p>
                    <p className="mt-0.5 text-muted">
                      {tenant?.name} ·{" "}
                      {tenant ? seatLocation(state, tenant.seatId) : ""} ·{" "}
                      {c.date}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => resolveComplaint(c.id)}
                    className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-pine transition hover:border-jade hover:text-jade"
                  >
                    {t("markResolved")}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <AnnouncementComposer />

      {payBill && (
        <PaymentModal bill={payBill} onClose={() => setPayBill(null)} />
      )}
      {bulkRemind && (
        <BulkRemindModal bills={dueBills} onClose={() => setBulkRemind(false)} />
      )}
      {receipt && (
        <ReceiptModal payment={receipt} onClose={() => setReceipt(null)} />
      )}
    </div>
  );
}
