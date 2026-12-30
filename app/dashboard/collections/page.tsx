"use client";

import { useMemo, useState } from "react";
import {
  BulkRemindModal,
  Field,
  PaymentModal,
  ReceiptModal,
  RemindButton,
  StatusPill,
  btnGhost,
  btnPrimary,
  inputCls,
} from "@/components/ui";
import {
  billPaid,
  billPending,
  billStatus,
  billTotal,
  monthKey,
  monthLabel,
  seatLocation,
  taka,
  useStore,
  type Bill,
  type Building,
  type Payment,
} from "@/lib/store";
import { useLang, type DictKey } from "@/lib/i18n";

type Filter = "all" | "due" | "paid" | "pending";

function shiftMonth(key: string, delta: number) {
  const [y, m] = key.split("-").map(Number);
  return monthKey(new Date(y, m - 1 + delta, 1));
}

/** Units form for one meter building + month; keyed by both so it prefills fresh. */
function MeterForm({ building, month }: { building: Building; month: string }) {
  const { state, applyMeterReadings } = useStore();
  const { t } = useLang();
  const [rate, setRate] = useState(building.meterRate || 12);
  const [units, setUnits] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      state.meterReadings
        .filter((r) => r.buildingId === building.id && r.month === month)
        .map((r) => [r.roomId, String(r.units)]),
    ),
  );
  const [msg, setMsg] = useState("");

  const rooms = state.rooms
    .filter((r) => r.buildingId === building.id)
    .sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true }));
  const buildingBills = state.bills.filter(
    (b) => b.buildingId === building.id && b.month === month,
  );
  const billedSeats = (roomId: string) =>
    buildingBills.filter(
      (b) => state.seats.find((s) => s.id === b.seatId)?.roomId === roomId,
    ).length;

  const rows = rooms.map((room) => {
    const roomUnits = Math.max(0, Number(units[room.id]) || 0);
    const amount = Math.round(roomUnits * Math.max(0, rate));
    const divisor = Math.max(
      1,
      billedSeats(room.id) || state.seats.filter((s) => s.roomId === room.id).length,
    );
    return { room, roomUnits, amount, perSeat: Math.round(amount / divisor) };
  });
  const total = rows.reduce((s, r) => s + r.amount, 0);
  const hasUnits = rows.some((r) => r.roomUnits > 0);

  return (
    <div className="mt-4 space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("ratePerUnit")}>
          <input
            className={inputCls}
            type="number"
            min={0}
            step="0.01"
            value={rate}
            onChange={(e) => setRate(Number(e.target.value))}
          />
        </Field>
        <div className="flex items-end pb-1 text-sm text-muted">
          <span>
            {t("previewWord")} · {t("meterPreviewTotal")}:{" "}
            <span className="font-semibold text-pine">{taka(total)}</span>
          </span>
        </div>
      </div>

      {rooms.length === 0 ? (
        <p className="rounded-2xl bg-stone p-4 text-sm text-muted">{t("noRoomsYet")}</p>
      ) : (
        <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line">
          {rows.map(({ room, amount, perSeat }) => (
            <div key={room.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-pine">
                  {t("roomWord2")} {room.number}
                  {room.flat ? <span className="font-normal text-muted"> · {room.flat}</span> : null}
                </p>
                <p className="text-xs text-muted">
                  {taka(amount)} · {taka(perSeat)} {t("perSeatWord")}
                </p>
              </div>
              <label className="flex items-center gap-2 text-muted">
                <span className="text-xs font-semibold uppercase tracking-wide">{t("unitsWord")}</span>
                <input
                  className="w-24 rounded-xl border border-line bg-white px-3 py-2 text-right font-semibold text-pine outline-none transition focus:border-jade"
                  type="number"
                  min={0}
                  step="0.01"
                  inputMode="decimal"
                  value={units[room.id] ?? ""}
                  onChange={(e) => setUnits((u) => ({ ...u, [room.id]: e.target.value }))}
                  placeholder="0"
                />
              </label>
            </div>
          ))}
        </div>
      )}

      {buildingBills.length === 0 && (
        <p className="rounded-2xl bg-stone p-4 text-sm font-semibold text-pine">
          {t("generateFirst")}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className={btnPrimary}
          disabled={buildingBills.length === 0 || !hasUnits || rate <= 0}
          onClick={() => {
            const unitsByRoom = Object.fromEntries(
              rows.filter((r) => r.roomUnits > 0).map((r) => [r.room.id, r.roomUnits]),
            );
            const n = applyMeterReadings({ buildingId: building.id, month, rate, unitsByRoom });
            setMsg(`${t("meterApplied")} ${n} ${t("billsWord")}`);
          }}
        >
          {t("applyMeter")} — {monthLabel(month)}
        </button>
        {msg && <p className="text-sm font-semibold text-jade">{msg}</p>}
      </div>
    </div>
  );
}

function MeterBillingSection({ month }: { month: string }) {
  const { state } = useStore();
  const { t } = useLang();
  const meterBuildings = state.buildings.filter((b) => b.utilityMode === "meter");
  const [pickedId, setPickedId] = useState("");
  const building = meterBuildings.find((b) => b.id === pickedId) ?? meterBuildings[0];

  return (
    <section className="mt-6 rounded-3xl border border-line bg-white px-5 py-5 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-xl font-semibold text-pine">{t("meterBilling")}</h2>
          <p className="mt-1 text-sm text-muted">
            {building ? t("meterNote") : t("noMeterBuilding")}
          </p>
        </div>
        {meterBuildings.length > 1 && building && (
          <select
            aria-label={t("buildings")}
            className={`${inputCls} w-auto max-w-full`}
            value={building.id}
            onChange={(e) => setPickedId(e.target.value)}
          >
            {meterBuildings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        )}
      </div>
      {building && (
        <MeterForm key={`${building.id}-${month}`} building={building} month={month} />
      )}
    </section>
  );
}

export default function CollectionsPage() {
  const {
    state,
    generateBills,
    applyLateFees,
    waiveLateFee,
    setPaymentStatus,
  } = useStore();
  const [month, setMonth] = useState(monthKey());
  const [filter, setFilter] = useState<Filter>("all");
  const [payBill, setPayBill] = useState<Bill | null>(null);
  const [msg, setMsg] = useState("");
  const [bulkRemind, setBulkRemind] = useState(false);
  const [receipt, setReceipt] = useState<Payment | null>(null);
  const { t } = useLang();

  const bills = useMemo(
    () =>
      state.bills
        .filter((b) => b.month === month)
        .sort((a, b) =>
          seatLocation(state, a.seatId).localeCompare(
            seatLocation(state, b.seatId),
            undefined,
            { numeric: true },
          ),
        ),
    [state, month],
  );

  const filtered = bills.filter((b) => {
    const st = billStatus(state, b);
    if (filter === "all") return true;
    if (filter === "due") return st === "due" || st === "overdue" || st === "partial";
    if (filter === "paid") return st === "paid";
    return st === "pending";
  });

  const collected = bills.reduce((s, b) => s + billPaid(state, b.id), 0);
  const expected = bills.reduce((s, b) => s + billTotal(b), 0);

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-jade">
            {t("collections")}
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-[-0.02em] text-pine">
            {monthLabel(month)}
          </h1>
          <p className="mt-2 text-muted">
            {taka(collected)} {t("collected")} · {taka(expected)}{" "}
            {t("ofExpected")} · {bills.length} {t("bills")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Previous month"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white font-semibold text-pine transition hover:border-jade"
            onClick={() => setMonth(shiftMonth(month, -1))}
          >
            ←
          </button>
          <button
            type="button"
            aria-label="Next month"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white font-semibold text-pine transition hover:border-jade"
            onClick={() => setMonth(shiftMonth(month, 1))}
          >
            →
          </button>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          className={btnPrimary}
          onClick={() => {
            const n = generateBills(month);
            setMsg(
              n > 0
                ? `${n} bills generated for ${monthLabel(month)}.`
                : `Bills for ${monthLabel(month)} already exist for everyone.`,
            );
          }}
        >
          {t("generateBills")} — {monthLabel(month)}
        </button>
        <button
          type="button"
          className={btnGhost}
          onClick={() => {
            const n = applyLateFees(month);
            setMsg(
              n > 0
                ? `Late fee applied to ${n} overdue bills.`
                : "No overdue bills need a late fee right now.",
            );
          }}
        >
          {t("applyLateFees")}
        </button>
        <button
          type="button"
          className="rounded-full border border-[#BFE6D2] bg-[#EAF7F0] px-5 py-2.5 text-sm font-semibold text-[#0B7558] transition hover:border-jade"
          onClick={() => setBulkRemind(true)}
        >
          {t("remindAll")}
        </button>
      </div>
      {msg && <p className="mt-3 text-sm font-semibold text-jade">{msg}</p>}

      <MeterBillingSection month={month} />

      <div className="mt-6 flex flex-wrap gap-2">
        {(
          [
            ["all", "all"],
            ["due", "statusDue"],
            ["paid", "paid"],
            ["pending", "trxPending"],
          ] as [Filter, DictKey][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              filter === key
                ? "bg-pine text-white"
                : "border border-line bg-white text-pine hover:border-jade"
            }`}
          >
            {t(label)}
          </button>
        ))}
      </div>

      <div className="mt-4 overflow-hidden rounded-3xl border border-line bg-white">
        {filtered.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-muted">
            {bills.length === 0
              ? `No bills for ${monthLabel(month)} yet — generate them above.`
              : "Nothing in this filter."}
          </p>
        ) : (
          <div className="divide-y divide-line">
            {filtered.map((bill) => {
              const tenant = state.tenants.find((t) => t.id === bill.tenantId);
              const paid = billPaid(state, bill.id);
              const due = billTotal(bill) - paid;
              const pending = billPending(state, bill.id);
              return (
                <div key={bill.id} className="px-6 py-4 text-sm">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-pine">{tenant?.name}</p>
                      <p className="truncate text-muted">
                        {seatLocation(state, bill.seatId)}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        Rent {taka(bill.rent)}
                        {bill.utility > 0 ? ` · utility ${taka(bill.utility)}` : ""}
                        {bill.lateFee > 0
                          ? bill.lateFeeWaived
                            ? " · late fee waived"
                            : ` · late fee ${taka(bill.lateFee)}`
                          : ""}
                        {paid > 0 ? ` · paid ${taka(paid)}` : ""}
                      </p>
                    </div>
                    <span className="font-semibold text-pine">
                      {due > 0 ? `${taka(due)} ${t("due")}` : taka(billTotal(bill))}
                    </span>
                    <StatusPill status={billStatus(state, bill)} />
                    {bill.lateFee > 0 && !bill.lateFeeWaived && due > 0 && (
                      <button
                        type="button"
                        className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-pine transition hover:border-jade hover:text-jade"
                        onClick={() => waiveLateFee(bill.id)}
                      >
                        {t("waive")}
                      </button>
                    )}
                    {due > 0 && <RemindButton bill={bill} />}
                    {due > 0 && (
                      <button
                        type="button"
                        className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-pine transition hover:border-jade hover:text-jade"
                        onClick={() => setPayBill(bill)}
                      >
                        {t("recordPayment")}
                      </button>
                    )}
                    {paid > 0 && (
                      <button
                        type="button"
                        className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-pine transition hover:border-jade hover:text-jade"
                        onClick={() => {
                          const last = [...state.payments]
                            .reverse()
                            .find(
                              (x) => x.billId === bill.id && x.status === "approved",
                            );
                          if (last) setReceipt(last);
                        }}
                      >
                        {t("receipt")}
                      </button>
                    )}
                  </div>
                  {pending.map((p) => (
                    <div
                      key={p.id}
                      className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl bg-stone px-4 py-3"
                    >
                      <p className="flex-1 text-muted">
                        Resident submitted {taka(p.amount)} via{" "}
                        {p.method === "bkash" ? "bKash" : p.method}
                        {p.trxId ? ` · TrxID ${p.trxId}` : ""} · {p.date}
                      </p>
                      <button
                        type="button"
                        className="rounded-full bg-jade px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-pine"
                        onClick={() => {
                          setPaymentStatus(p.id, "approved");
                          setReceipt({ ...p, status: "approved" });
                        }}
                      >
                        {t("approve")}
                      </button>
                      <button
                        type="button"
                        className="rounded-full border border-line bg-white px-4 py-1.5 text-sm font-semibold text-muted transition hover:border-red-300 hover:text-red-700"
                        onClick={() => setPaymentStatus(p.id, "rejected")}
                      >
                        {t("reject")}
                      </button>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {payBill && (
        <PaymentModal bill={payBill} onClose={() => setPayBill(null)} />
      )}
      {bulkRemind && (
        <BulkRemindModal
          bills={bills.filter((b) => billStatus(state, b) !== "paid")}
          onClose={() => setBulkRemind(false)}
        />
      )}
      {receipt && (
        <ReceiptModal payment={receipt} onClose={() => setReceipt(null)} />
      )}
    </div>
  );
}
