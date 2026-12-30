"use client";

import { useMemo, useState } from "react";
import Logo from "@/components/Logo";
import { Modal, btnGhost, btnPrimary, inputCls } from "@/components/ui";
import { useLang } from "@/lib/i18n";
import {
  billPaid,
  billTotal,
  monthKey,
  monthLabel,
  seatLocation,
  taka,
  useStore,
  type Building,
  type State,
} from "@/lib/store";

function shiftMonth(key: string, delta: number) {
  const [y, m] = key.split("-").map(Number);
  return monthKey(new Date(y, m - 1 + delta, 1));
}

function downloadCsv(filename: string, rows: (string | number)[][]) {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const blob = new Blob(["\uFEFF" + rows.map((r) => r.map(esc).join(",")).join("\n")], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

interface Totals {
  expected: number;
  collected: number;
  due: number;
  bills: number;
}

function totalsFor(state: State, billIds: Set<string>): Totals {
  const bills = state.bills.filter((b) => billIds.has(b.id));
  const expected = bills.reduce((s, b) => s + billTotal(b), 0);
  const collected = bills.reduce((s, b) => s + billPaid(state, b.id), 0);
  return { expected, collected, due: Math.max(expected - collected, 0), bills: bills.length };
}

function StatementModal({
  building,
  month,
  onClose,
}: {
  building: Building;
  month: string;
  onClose: () => void;
}) {
  const { state } = useStore();
  const { t } = useLang();
  const [note, setNote] = useState("");
  const bills = state.bills.filter(
    (b) => b.buildingId === building.id && b.month === month,
  );
  const totals = totalsFor(state, new Set(bills.map((b) => b.id)));
  const rooms = state.rooms.filter((r) => r.buildingId === building.id);
  const seats = state.seats.filter((s) => rooms.some((r) => r.id === s.roomId));
  const vacant = seats.filter((s) => !s.tenantId).length;
  const expensesTotal = state.expenses
    .filter((e) => e.buildingId === building.id && e.date.startsWith(month))
    .reduce((sum, e) => sum + e.amount, 0);
  const rows: [string, string][] = [
    [t("month"), monthLabel(month)],
    [t("expected"), taka(totals.expected)],
    [t("collectedWord"), taka(totals.collected)],
    [t("dueWord"), taka(totals.due)],
    [
      t("collectionRate"),
      totals.expected > 0
        ? `${Math.round((totals.collected / totals.expected) * 100)}%`
        : "—",
    ],
    [t("expensesWord"), taka(expensesTotal)],
    [t("netWord"), taka(totals.collected - expensesTotal)],
    [t("occupiedCount"), String(seats.length - vacant)],
    [t("vacantCount"), String(vacant)],
  ];
  return (
    <Modal title={t("ownerStatement")} onClose={onClose}>
      <div id="receipt" className="rounded-2xl border border-line bg-white p-6">
        <div className="flex items-center justify-between border-b border-line pb-4">
          <Logo markClassName="h-10 w-10" />
          <span className="rounded-full bg-mist px-3 py-1 text-xs font-semibold text-pine">
            {building.name} · {building.area}
          </span>
        </div>
        <dl className="mt-4 space-y-2.5 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4">
              <dt className="text-muted">{k}</dt>
              <dd className="text-right font-semibold text-pine">{v}</dd>
            </div>
          ))}
        </dl>
        {note.trim() && (
          <p className="mt-5 border-t border-line pt-4 text-sm text-muted">
            <span className="font-semibold text-pine">{t("brokerNote")}: </span>
            {note}
          </p>
        )}
      </div>
      <div className="mt-5 print:hidden">
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-muted">
            {t("brokerNote")}
          </span>
          <textarea
            className={`${inputCls} min-h-20`}
            placeholder={t("brokerNotePlaceholder")}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
        <div className="mt-4 flex gap-3">
          <button
            type="button"
            className={`${btnPrimary} flex-1`}
            onClick={() => window.print()}
          >
            {t("printStatement")}
          </button>
          <button type="button" className={btnGhost} onClick={onClose}>
            {t("close")}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export default function ReportsPage() {
  const { state } = useStore();
  const { t } = useLang();
  const [month, setMonth] = useState(monthKey());
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [statementFor, setStatementFor] = useState<Building | null>(null);

  const monthBills = useMemo(
    () => state.bills.filter((b) => b.month === month),
    [state, month],
  );
  const totals = totalsFor(state, new Set(monthBills.map((b) => b.id)));
  const rate =
    totals.expected > 0 ? Math.round((totals.collected / totals.expected) * 100) : 0;

  const buildingRows = state.buildings.map((building) => ({
    building,
    totals: totalsFor(
      state,
      new Set(monthBills.filter((b) => b.buildingId === building.id).map((b) => b.id)),
    ),
  }));

  const floorRows = useMemo(() => {
    const map = new Map<string, { label: string; ids: Set<string> }>();
    for (const bill of monthBills) {
      const seat = state.seats.find((s) => s.id === bill.seatId);
      const room = seat && state.rooms.find((r) => r.id === seat.roomId);
      const floor = room && state.floors.find((f) => f.id === room.floorId);
      const building = state.buildings.find((b) => b.id === bill.buildingId);
      if (!floor || !building) continue;
      const key = `${building.id}-${floor.number}`;
      if (!map.has(key))
        map.set(key, {
          label: `${building.name} · ${t("floor")} ${floor.number}`,
          ids: new Set(),
        });
      map.get(key)!.ids.add(bill.id);
    }
    return [...map.values()]
      .map((row) => ({ label: row.label, totals: totalsFor(state, row.ids) }))
      .sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));
  }, [state, monthBills, t]);

  const exportTenants = () =>
    downloadCsv("varakhata-residents.csv", [
      ["Name", "Phone", "Father", "Father phone", "Location", "Seat rent", "Advance held", "Status", "Move-in"],
      ...state.tenants.map((tenant) => {
        const seat = state.seats.find((s) => s.id === tenant.seatId);
        return [
          tenant.name, tenant.phone, tenant.fatherName, tenant.fatherPhone,
          seatLocation(state, tenant.seatId), seat?.rent ?? "", tenant.advancePaid,
          tenant.status, tenant.moveIn,
        ];
      }),
    ]);

  const exportBills = () =>
    downloadCsv(`varakhata-bills-${month}.csv`, [
      ["Month", "Resident", "Phone", "Location", "Rent", "Utility", "Late fee", "Total", "Paid", "Due"],
      ...monthBills.map((bill) => {
        const tenant = state.tenants.find((x) => x.id === bill.tenantId);
        const paid = billPaid(state, bill.id);
        return [
          bill.month, tenant?.name ?? "", tenant?.phone ?? "",
          seatLocation(state, bill.seatId), bill.rent, bill.utility,
          bill.lateFeeWaived ? 0 : bill.lateFee, billTotal(bill), paid,
          Math.max(billTotal(bill) - paid, 0),
        ];
      }),
    ]);

  const exportPayments = () =>
    downloadCsv(`varakhata-payments-${month}.csv`, [
      ["Date", "Month", "Resident", "Location", "Amount", "Method", "TrxID", "Status"],
      ...state.payments
        .filter((p) => monthBills.some((b) => b.id === p.billId))
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((p) => {
          const bill = state.bills.find((b) => b.id === p.billId);
          const tenant = bill && state.tenants.find((x) => x.id === bill.tenantId);
          return [
            p.date, bill?.month ?? "", tenant?.name ?? "",
            bill ? seatLocation(state, bill.seatId) : "", p.amount, p.method,
            p.trxId ?? "", p.status,
          ];
        }),
    ]);

  const monthExpensesTotal = state.expenses
    .filter((e) => e.date.startsWith(month))
    .reduce((sum, e) => sum + e.amount, 0);

  // Yearly summary: one row per month of the picked year.
  // Collected = approved payments (billPaid) for bills of that month;
  // expenses = expense records whose date falls in that month.
  const yearlyRows = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const key = `${year}-${String(i + 1).padStart(2, "0")}`;
        const bills = state.bills.filter((b) => b.month === key);
        const expected = bills.reduce((s, b) => s + billTotal(b), 0);
        const collected = bills.reduce((s, b) => s + billPaid(state, b.id), 0);
        const expenses = state.expenses
          .filter((e) => e.date.startsWith(key))
          .reduce((s, e) => s + e.amount, 0);
        return { key, expected, collected, expenses, net: collected - expenses };
      }),
    [state, year],
  );
  const yearlyTotals = yearlyRows.reduce(
    (acc, row) => ({
      expected: acc.expected + row.expected,
      collected: acc.collected + row.collected,
      expenses: acc.expenses + row.expenses,
      net: acc.net + row.net,
    }),
    { expected: 0, collected: 0, expenses: 0, net: 0 },
  );
  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from(
    new Set([
      ...Array.from({ length: 7 }, (_, i) => currentYear - 5 + i),
      year,
    ]),
  ).sort((a, b) => a - b);

  const exportYearly = () =>
    downloadCsv(`varakhata-yearly-${year}.csv`, [
      [t("month"), t("expectedWord"), t("collected"), t("expensesWord"), t("netWord")],
      ...yearlyRows.map((row) => [
        monthLabel(row.key),
        row.expected,
        row.collected,
        row.expenses,
        row.net,
      ]),
      [
        t("totalWord"),
        yearlyTotals.expected,
        yearlyTotals.collected,
        yearlyTotals.expenses,
        yearlyTotals.net,
      ],
    ]);
  const stats: [string, string][] = [
    [t("expected"), taka(totals.expected)],
    [t("collectedWord"), taka(totals.collected)],
    [t("dueWord"), taka(totals.due)],
    [t("collectionRate"), `${rate}%`],
    [t("expensesWord"), taka(monthExpensesTotal)],
    [t("netWord"), taka(totals.collected - monthExpensesTotal)],
  ];

  const table = (rows: { label: string; totals: Totals }[]) => (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] text-sm">
        <thead>
          <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
            <th className="px-6 py-3 font-semibold">{t("area")}</th>
            <th className="px-4 py-3 text-right font-semibold">{t("expected")}</th>
            <th className="px-4 py-3 text-right font-semibold">{t("collectedWord")}</th>
            <th className="px-6 py-3 text-right font-semibold">{t("dueWord")}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row) => (
            <tr key={row.label}>
              <td className="px-6 py-3.5 font-semibold text-pine">{row.label}</td>
              <td className="px-4 py-3.5 text-right">{taka(row.totals.expected)}</td>
              <td className="px-4 py-3.5 text-right font-semibold text-jade">
                {taka(row.totals.collected)}
              </td>
              <td className="px-6 py-3.5 text-right">{taka(row.totals.due)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-jade">
            {t("reports")}
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-[-0.02em] text-pine">
            {monthLabel(month)}
          </h1>
          <p className="mt-2 text-muted">{t("reportsNote")}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={t("previousMonth")}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white font-semibold text-pine transition hover:border-jade"
            onClick={() => setMonth(shiftMonth(month, -1))}
          >
            ←
          </button>
          <button
            type="button"
            aria-label={t("nextMonth")}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white font-semibold text-pine transition hover:border-jade"
            onClick={() => setMonth(shiftMonth(month, 1))}
          >
            →
          </button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-3">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-3xl border border-line bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              {label}
            </p>
            <p className="mt-2 font-display text-3xl font-semibold text-pine">{value}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 h-2.5 overflow-hidden rounded-full bg-mist">
        <div
          className="h-full rounded-full bg-jade transition-all"
          style={{ width: `${Math.min(rate, 100)}%` }}
        />
      </div>

      {monthBills.length === 0 ? (
        <p className="mt-8 rounded-3xl border border-line bg-white px-6 py-10 text-center text-sm text-muted">
          {t("noBillsMonth")}
        </p>
      ) : (
        <>
          <section className="mt-8 overflow-hidden rounded-3xl border border-line bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-5">
              <h2 className="font-display text-2xl font-semibold text-pine">
                {t("buildingWise")}
              </h2>
              <span className="text-sm text-muted">
                {totals.bills} {t("bills")}
              </span>
            </div>
            {table(
              buildingRows.map((row) => ({
                label: `${row.building.name} · ${row.building.area}`,
                totals: row.totals,
              })),
            )}
            <div className="flex flex-wrap gap-2 border-t border-line px-6 py-4">
              {state.buildings.map((building) => (
                <button
                  key={building.id}
                  type="button"
                  className="rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-pine transition hover:border-jade"
                  onClick={() => setStatementFor(building)}
                >
                  {t("ownerStatement")} · {building.name}
                </button>
              ))}
            </div>
          </section>

          <section className="mt-6 overflow-hidden rounded-3xl border border-line bg-white">
            <h2 className="border-b border-line px-6 py-5 font-display text-2xl font-semibold text-pine">
              {t("floorWise")}
            </h2>
            {table(floorRows)}
          </section>
        </>
      )}

      <section className="mt-6 overflow-hidden rounded-3xl border border-line bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-5">
          <h2 className="font-display text-2xl font-semibold text-pine">
            {t("yearlySummary")}
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={`${t("yearlySummary")} ${year - 1}`}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white font-semibold text-pine transition hover:border-jade"
              onClick={() => setYear(year - 1)}
            >
              ←
            </button>
            <select
              aria-label={t("yearlySummary")}
              className="h-10 rounded-full border border-line bg-white px-4 text-sm font-semibold text-pine outline-none transition focus:border-jade focus:ring-2 focus:ring-mint/40"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
            <button
              type="button"
              aria-label={`${t("yearlySummary")} ${year + 1}`}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white font-semibold text-pine transition hover:border-jade"
              onClick={() => setYear(year + 1)}
            >
              →
            </button>
            <button type="button" className={btnGhost} onClick={exportYearly}>
              ↓ {t("exportCsv")}
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
                <th className="px-6 py-3 font-semibold">{t("month")}</th>
                <th className="px-4 py-3 text-right font-semibold">
                  {t("expectedWord")}
                </th>
                <th className="px-4 py-3 text-right font-semibold">
                  {t("collected")}
                </th>
                <th className="px-4 py-3 text-right font-semibold">
                  {t("expensesWord")}
                </th>
                <th className="px-6 py-3 text-right font-semibold">
                  {t("netWord")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {yearlyRows.map((row) => (
                <tr key={row.key} className={row.key === month ? "bg-mist/50" : undefined}>
                  <td className="px-6 py-3.5 font-semibold text-pine">
                    {monthLabel(row.key)}
                  </td>
                  <td className="px-4 py-3.5 text-right">{taka(row.expected)}</td>
                  <td className="px-4 py-3.5 text-right font-semibold text-jade">
                    {taka(row.collected)}
                  </td>
                  <td className="px-4 py-3.5 text-right">{taka(row.expenses)}</td>
                  <td
                    className={`px-6 py-3.5 text-right font-semibold ${
                      row.net < 0 ? "text-red-700" : "text-pine"
                    }`}
                  >
                    {taka(row.net)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-line bg-mist text-sm font-bold text-pine">
                <td className="px-6 py-3.5">
                  {t("totalWord")} · {year}
                </td>
                <td className="px-4 py-3.5 text-right">{taka(yearlyTotals.expected)}</td>
                <td className="px-4 py-3.5 text-right text-jade">
                  {taka(yearlyTotals.collected)}
                </td>
                <td className="px-4 py-3.5 text-right">{taka(yearlyTotals.expenses)}</td>
                <td
                  className={`px-6 py-3.5 text-right ${
                    yearlyTotals.net < 0 ? "text-red-700" : ""
                  }`}
                >
                  {taka(yearlyTotals.net)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <section className="mt-6 rounded-3xl border border-line bg-white p-6">
        <h2 className="font-display text-2xl font-semibold text-pine">{t("exportCsv")}</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className={btnGhost} onClick={exportTenants}>
            ↓ {t("exportTenants")}
          </button>
          <button type="button" className={btnGhost} onClick={exportBills}>
            ↓ {t("exportBills")}
          </button>
          <button type="button" className={btnGhost} onClick={exportPayments}>
            ↓ {t("exportPayments")}
          </button>
        </div>
      </section>

      {statementFor && (
        <StatementModal
          building={statementFor}
          month={month}
          onClose={() => setStatementFor(null)}
        />
      )}
    </div>
  );
}
