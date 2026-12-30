"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import Logo from "@/components/Logo";
import { TenantAnnouncements } from "@/components/Announcements";
import { Field, StatusPill, btnGhost, btnPrimary, inputCls } from "@/components/ui";
import { LangToggle, useLang } from "@/lib/i18n";
import {
  billPaid,
  billStatus,
  billTotal,
  monthKey,
  monthLabel,
  seatLocation,
  taka,
  useStore,
} from "@/lib/store";

const digits = (s: string) => s.replace(/\D/g, "").replace(/^880/, "0");

export default function TenantPortalPage() {
  const { state, recordPayment, addComplaint, setTenantStatus } = useStore();
  const { t } = useLang();
  const [phone, setPhone] = useState("");
  const [tenantId, setTenantId] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);
  const [amount, setAmount] = useState("");
  const [trxId, setTrxId] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [complaint, setComplaint] = useState("");
  const [complaintSent, setComplaintSent] = useState(false);

  const tenant = state.tenants.find((x) => x.id === tenantId && x.status !== "left");
  const month = monthKey();
  const bill = tenant
    ? state.bills.find((b) => b.tenantId === tenant.id && b.month === month)
    : undefined;
  const seat = tenant && state.seats.find((s) => s.id === tenant.seatId);
  const room = seat && state.rooms.find((r) => r.id === seat.roomId);
  const building = room && state.buildings.find((b) => b.id === room.buildingId);

  const history = useMemo(() => {
    if (!tenant) return [];
    const billIds = new Set(
      state.bills.filter((b) => b.tenantId === tenant.id).map((b) => b.id),
    );
    return state.payments
      .filter((p) => billIds.has(p.billId))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [state, tenant]);

  const myComplaints = tenant
    ? state.complaints.filter((c) => c.tenantId === tenant.id)
    : [];

  const lookup = () => {
    const found = state.tenants.find(
      (x) => x.status !== "left" && digits(x.phone) === digits(phone),
    );
    if (found) {
      setTenantId(found.id);
      setNotFound(false);
      setSubmitted(false);
    } else {
      setTenantId(null);
      setNotFound(true);
    }
  };

  const due = bill ? Math.max(billTotal(bill) - billPaid(state, bill.id), 0) : 0;

  return (
    <main id="main" className="min-h-screen bg-stone text-ink">
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo markClassName="h-9 w-9" />
        <div className="flex items-center gap-3">
          <LangToggle />
          <Link
            href="/"
            className="rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-pine transition hover:border-jade"
          >
            {t("viewSite")}
          </Link>
        </div>
      </header>

      <section className="mx-auto w-full max-w-3xl px-5 pb-16 sm:px-8">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-jade">
          {t("tenantPortal")}
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-[-0.02em] text-pine">
          {t("tenantPortalTitle")}
        </h1>
        <p className="mt-2 max-w-xl text-muted">{t("tenantPortalNote")}</p>

        {!tenant ? (
          <div className="mt-8 rounded-3xl border border-line bg-white p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <Field label={t("enterPhone")}>
                  <input
                    className={inputCls}
                    inputMode="tel"
                    placeholder="017..."
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && lookup()}
                  />
                </Field>
              </div>
              <button type="button" className={btnPrimary} onClick={lookup}>
                {t("viewMyBill")}
              </button>
            </div>
            {notFound && (
              <p className="mt-4 rounded-2xl bg-[#FBE9E7] px-4 py-3 text-sm text-[#93302A]">
                {t("tenantNotFound")}
              </p>
            )}
            <p className="mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
              {t("orPickSample")}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {state.tenants
                .filter((x) => x.status !== "left")
                .slice(0, 6)
                .map((x) => (
                  <button
                    key={x.id}
                    type="button"
                    onClick={() => {
                      setPhone(x.phone);
                      setTenantId(x.id);
                      setNotFound(false);
                    }}
                    className="rounded-full border border-line bg-stone px-4 py-2 text-sm font-semibold text-pine transition hover:border-jade"
                  >
                    {x.name} · {x.phone}
                  </button>
                ))}
            </div>
          </div>
        ) : (
          <div className="mt-8 space-y-5">
            {/* Identity */}
            <div className="rounded-3xl bg-pine p-6 text-white">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-3xl font-semibold">{tenant.name}</h2>
                  <p className="mt-1 text-white/70">
                    {seatLocation(state, tenant.seatId)} · {tenant.phone}
                  </p>
                  {tenant.status === "notice" && (
                    <span className="mt-3 inline-block rounded-full bg-[#F7ECD2] px-3 py-1 text-xs font-semibold text-[#7A5A12]">
                      {t("noticeGiven")}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  className="rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white/80 transition hover:border-mint hover:text-white"
                  onClick={() => {
                    setTenantId(null);
                    setPhone("");
                  }}
                >
                  {t("switchTenant")}
                </button>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-3 text-sm">
                <div className="rounded-2xl bg-white/5 p-4">
                  <p className="text-white/60">{t("seatRent")}</p>
                  <p className="mt-1 text-lg font-bold">{seat ? taka(seat.rent) : "—"}</p>
                </div>
                <div className="rounded-2xl bg-white/5 p-4">
                  <p className="text-white/60">{t("advanceHeld")}</p>
                  <p className="mt-1 text-lg font-bold">{taka(tenant.advancePaid)}</p>
                </div>
                <div className="rounded-2xl bg-white/5 p-4">
                  <p className="text-white/60">{t("dueNow")}</p>
                  <p className="mt-1 text-lg font-bold text-mint">{taka(due)}</p>
                </div>
              </div>
            </div>

            {/* Current bill + pay */}
            <div className="rounded-3xl border border-line bg-white p-6">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display text-2xl font-semibold text-pine">
                  {t("currentBill")} · {monthLabel(month)}
                </h3>
                {bill && <StatusPill status={billStatus(state, bill)} />}
              </div>
              {!bill ? (
                <p className="mt-4 text-sm text-muted">{t("billNotGenerated")}</p>
              ) : (
                <>
                  <dl className="mt-4 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-muted">{t("rentWord")}</dt>
                      <dd className="font-semibold text-pine">{taka(bill.rent)}</dd>
                    </div>
                    {bill.utility > 0 && (
                      <div className="flex justify-between">
                        <dt className="text-muted">{t("utilityWord")}</dt>
                        <dd className="font-semibold text-pine">{taka(bill.utility)}</dd>
                      </div>
                    )}
                    {bill.lateFee > 0 && (
                      <div className="flex justify-between">
                        <dt className="text-muted">{t("lateFee")}</dt>
                        <dd className="font-semibold text-pine">
                          {bill.lateFeeWaived ? taka(0) : taka(bill.lateFee)}
                        </dd>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-line pt-2">
                      <dt className="text-muted">{t("totalBill")}</dt>
                      <dd className="font-semibold text-pine">{taka(billTotal(bill))}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-muted">{t("paidSoFar")}</dt>
                      <dd className="font-semibold text-jade">
                        {taka(billPaid(state, bill.id))}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="font-semibold text-pine">{t("dueNow")}</dt>
                      <dd className="font-bold text-pine">{taka(due)}</dd>
                    </div>
                  </dl>
                  <p className="mt-3 text-sm text-muted">
                    {t("deadlineBy")} {building?.deadlineDay ?? 12}.
                  </p>

                  {building?.bkashNumber && due > 0 && (
                    <div className="mt-5 rounded-2xl bg-stone p-4">
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                        {t("payToBkash")}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-3">
                        <span className="text-xl font-bold tracking-wide text-pine">
                          {building.bkashNumber}
                        </span>
                        <button
                          type="button"
                          className="rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-pine transition hover:border-jade"
                          onClick={async () => {
                            await navigator.clipboard.writeText(building.bkashNumber!);
                            setCopied(true);
                          }}
                        >
                          {copied ? t("copied") : t("copyNumber")}
                        </button>
                      </div>
                    </div>
                  )}

                  {due > 0 &&
                    (submitted ? (
                      <p className="mt-5 rounded-2xl bg-mist px-4 py-3 text-sm font-semibold text-pine">
                        {t("paymentSubmitted")}
                      </p>
                    ) : (
                      <div className="mt-5 grid gap-4 sm:grid-cols-2">
                        <Field label={t("amountPaid")}>
                          <input
                            className={inputCls}
                            type="number"
                            min={1}
                            placeholder={String(due)}
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                          />
                        </Field>
                        <Field label={t("trxId")}>
                          <input
                            className={inputCls}
                            placeholder="e.g. 9HX7K2LMNP"
                            value={trxId}
                            onChange={(e) => setTrxId(e.target.value)}
                          />
                        </Field>
                        <button
                          type="button"
                          className={`${btnPrimary} sm:col-span-2`}
                          disabled={!trxId.trim()}
                          onClick={() => {
                            recordPayment({
                              billId: bill.id,
                              amount: Number(amount) > 0 ? Number(amount) : due,
                              method: "bkash",
                              trxId: trxId.trim(),
                              status: "pending",
                            });
                            setSubmitted(true);
                            setTrxId("");
                            setAmount("");
                          }}
                        >
                          {t("submitPayment")}
                        </button>
                      </div>
                    ))}
                </>
              )}
            </div>

            <TenantAnnouncements buildingId={building?.id} />

            {/* History */}
            <div className="overflow-hidden rounded-3xl border border-line bg-white">
              <h3 className="border-b border-line px-6 py-5 font-display text-2xl font-semibold text-pine">
                {t("paymentHistory")}
              </h3>
              {history.length === 0 ? (
                <p className="px-6 py-8 text-center text-sm text-muted">
                  {t("noPaymentsYet")}
                </p>
              ) : (
                <div className="divide-y divide-line">
                  {history.map((p) => {
                    const b = state.bills.find((x) => x.id === p.billId);
                    return (
                      <div key={p.id} className="flex flex-wrap items-center gap-3 px-6 py-4 text-sm">
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-pine">
                            {b ? monthLabel(b.month) : ""} ·{" "}
                            {p.method === "bkash" ? "bKash" : t(p.method === "cash" ? "cash" : "bank")}
                            {p.trxId ? ` · ${p.trxId}` : ""}
                          </p>
                          <p className="text-muted">
                            {p.date}
                            {p.status === "pending" ? ` · ${t("pendingApprovalShort")}` : ""}
                          </p>
                        </div>
                        <span className="font-bold text-pine">{taka(p.amount)}</span>
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            p.status === "approved"
                              ? "bg-mist text-pine"
                              : "bg-[#E4EBFB] text-[#2B4A8C]"
                          }`}
                        >
                          {p.status === "approved" ? t("paid") : t("trxPending")}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Complaint + leave */}
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="rounded-3xl border border-line bg-white p-6">
                <h3 className="font-display text-2xl font-semibold text-pine">
                  {t("raiseComplaint")}
                </h3>
                <textarea
                  className={`${inputCls} mt-4 min-h-24`}
                  placeholder={t("complaintPlaceholder")}
                  value={complaint}
                  onChange={(e) => setComplaint(e.target.value)}
                />
                <button
                  type="button"
                  className={`${btnPrimary} mt-3 w-full`}
                  disabled={!complaint.trim()}
                  onClick={() => {
                    addComplaint(tenant.id, complaint.trim());
                    setComplaint("");
                    setComplaintSent(true);
                  }}
                >
                  {t("sendComplaint")}
                </button>
                {complaintSent && (
                  <p className="mt-3 text-sm font-semibold text-jade">{t("complaintSent")}</p>
                )}
                {myComplaints.length > 0 && (
                  <div className="mt-5">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                      {t("yourComplaints")}
                    </p>
                    <ul className="mt-2 space-y-2 text-sm">
                      {myComplaints.map((c) => (
                        <li key={c.id} className="flex items-start justify-between gap-3">
                          <span className="text-ink">{c.text}</span>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              c.status === "resolved"
                                ? "bg-mist text-pine"
                                : "bg-[#F7ECD2] text-[#7A5A12]"
                            }`}
                          >
                            {c.status === "resolved" ? t("resolved") : t("openWord")}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="rounded-3xl border border-line bg-white p-6">
                <h3 className="font-display text-2xl font-semibold text-pine">
                  {t("leaveNotice")}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {t("leaveNoticeNote")}
                </p>
                <p className="mt-3 text-sm text-muted">
                  {t("advanceHeld")}:{" "}
                  <span className="font-semibold text-pine">{taka(tenant.advancePaid)}</span>
                </p>
                {tenant.status === "notice" ? (
                  <p className="mt-4 rounded-2xl bg-[#F7ECD2] px-4 py-3 text-sm font-semibold text-[#7A5A12]">
                    {t("noticeGiven")}
                  </p>
                ) : (
                  <button
                    type="button"
                    className={`${btnGhost} mt-4 w-full`}
                    onClick={() => {
                      if (confirm(t("leaveConfirm"))) setTenantStatus(tenant.id, "notice");
                    }}
                  >
                    {t("leaveNotice")}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
