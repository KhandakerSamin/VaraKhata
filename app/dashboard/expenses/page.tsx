"use client";

import { useMemo, useState } from "react";
import { Field, btnGhost, btnPrimary, inputCls } from "@/components/ui";
import { useLang, type DictKey } from "@/lib/i18n";
import {
  monthKey,
  monthLabel,
  taka,
  useStore,
  type ExpenseCategory,
} from "@/lib/store";

const CATEGORIES: { key: ExpenseCategory; label: DictKey }[] = [
  { key: "repair", label: "catRepair" },
  { key: "cleaning", label: "catCleaning" },
  { key: "electricity", label: "catElectricity" },
  { key: "water", label: "catWater" },
  { key: "other", label: "catOther" },
];

function shiftMonth(key: string, delta: number) {
  const [y, m] = key.split("-").map(Number);
  return monthKey(new Date(y, m - 1 + delta, 1));
}

export default function ExpensesPage() {
  const { state, addExpense, deleteExpense } = useStore();
  const { t } = useLang();
  const [month, setMonth] = useState(monthKey());
  const [form, setForm] = useState({
    buildingId: "",
    category: "repair" as ExpenseCategory,
    amount: "",
    date: new Date().toISOString().slice(0, 10),
    note: "",
  });

  const monthExpenses = useMemo(
    () =>
      state.expenses
        .filter((e) => e.date.startsWith(month))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [state.expenses, month],
  );
  const total = monthExpenses.reduce((s, e) => s + e.amount, 0);
  const byCategory = CATEGORIES.map((c) => ({
    ...c,
    total: monthExpenses
      .filter((e) => e.category === c.key)
      .reduce((s, e) => s + e.amount, 0),
  })).filter((c) => c.total > 0);
  const byBuilding = state.buildings.map((b) => ({
    building: b,
    total: monthExpenses
      .filter((e) => e.buildingId === b.id)
      .reduce((s, e) => s + e.amount, 0),
  }));

  const buildingId = form.buildingId || state.buildings[0]?.id || "";

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-jade">{t("expenses")}</p>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-[-0.02em] text-pine">
            {t("expensesTitle")}
          </h1>
          <p className="mt-2 max-w-2xl text-muted">{t("expensesNote")}</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" aria-label={t("previousMonth")} className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white font-semibold text-pine transition hover:border-jade" onClick={() => setMonth(shiftMonth(month, -1))}>←</button>
          <span className="min-w-36 text-center font-semibold text-pine">{monthLabel(month)}</span>
          <button type="button" aria-label={t("nextMonth")} className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white font-semibold text-pine transition hover:border-jade" onClick={() => setMonth(shiftMonth(month, 1))}>→</button>
        </div>
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <section className="h-fit rounded-3xl border border-line bg-white p-6">
          <h2 className="font-display text-2xl font-semibold text-pine">{t("addExpense")}</h2>
          <form
            className="mt-4 grid grid-cols-2 gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!buildingId || !form.amount) return;
              addExpense({
                buildingId,
                category: form.category,
                amount: Number(form.amount),
                date: form.date,
                note: form.note.trim() || undefined,
              });
              setForm({ ...form, amount: "", note: "" });
              setMonth(form.date.slice(0, 7));
            }}
          >
            <div className="col-span-2">
              <Field label={t("building")}>
                <select className={inputCls} value={buildingId} onChange={(e) => setForm({ ...form, buildingId: e.target.value })}>
                  {state.buildings.map((b) => (
                    <option key={b.id} value={b.id}>{b.name} · {b.area}</option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label={t("expenseCategory")}>
              <select className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as ExpenseCategory })}>
                {CATEGORIES.map((c) => (
                  <option key={c.key} value={c.key}>{t(c.label)}</option>
                ))}
              </select>
            </Field>
            <Field label={t("amountTaka")}>
              <input className={inputCls} inputMode="numeric" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value.replace(/\D/g, "") })} required />
            </Field>
            <Field label={t("date")}>
              <input type="date" className={inputCls} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
            </Field>
            <Field label={t("noteOptional")}>
              <input className={inputCls} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
            </Field>
            <button type="submit" className={`${btnPrimary} col-span-2`}>{t("addExpense")}</button>
          </form>

          <div className="mt-6 border-t border-line pt-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">{t("monthExpenses")}</p>
            <p className="mt-1 font-display text-4xl font-semibold text-pine">{taka(total)}</p>
            {byCategory.length > 0 && (
              <dl className="mt-4 space-y-2 text-sm">
                {byCategory.map((c) => (
                  <div key={c.key} className="flex justify-between">
                    <dt className="text-muted">{t(c.label)}</dt>
                    <dd className="font-semibold text-pine">{taka(c.total)}</dd>
                  </div>
                ))}
              </dl>
            )}
            {byBuilding.length > 1 && (
              <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
                {byBuilding.map(({ building, total: bt }) => (
                  <div key={building.id} className="flex justify-between">
                    <dt className="text-muted">{building.name}</dt>
                    <dd className="font-semibold text-pine">{taka(bt)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </section>

        <section className="h-fit overflow-hidden rounded-3xl border border-line bg-white">
          <h2 className="border-b border-line px-6 py-5 font-display text-2xl font-semibold text-pine">
            {monthLabel(month)} · {monthExpenses.length}
          </h2>
          {monthExpenses.length === 0 ? (
            <p className="px-6 py-10 text-center text-sm text-muted">{t("noExpenses")}</p>
          ) : (
            <ul className="divide-y divide-line">
              {monthExpenses.map((e) => {
                const building = state.buildings.find((b) => b.id === e.buildingId);
                const cat = CATEGORIES.find((c) => c.key === e.category);
                return (
                  <li key={e.id} className="flex items-center justify-between gap-4 px-6 py-4">
                    <div>
                      <p className="font-semibold text-pine">
                        {cat ? t(cat.label) : e.category}
                        <span className="ml-2 text-sm font-normal text-muted">{building?.name}</span>
                      </p>
                      <p className="mt-0.5 text-sm text-muted">
                        {e.date}{e.note ? ` · ${e.note}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-display text-xl font-semibold text-pine">{taka(e.amount)}</span>
                      <button
                        type="button"
                        className="rounded-full px-2 py-1 text-xs font-semibold text-muted transition hover:text-[#93302A]"
                        onClick={() => deleteExpense(e.id)}
                      >
                        {t("remove")}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="border-t border-line px-6 py-4">
            <a href="/dashboard/reports" className={`${btnGhost} inline-block`}>
              {t("reports")} →
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
