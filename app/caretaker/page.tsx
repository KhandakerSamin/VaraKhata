"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Logo from "@/components/Logo";
import { Field, Modal, StatusPill, btnGhost, btnPrimary, inputCls } from "@/components/ui";
import {
  billPaid,
  billStatus,
  billTotal,
  monthKey,
  seatLocation,
  taka,
  useStore,
  type Bill,
} from "@/lib/store";
import { LangToggle, useLang } from "@/lib/i18n";
import { reminderLink, waNumber } from "@/lib/whatsapp";

export default function CaretakerPage() {
  const { state, recordPayment } = useStore();
  const { lang, t } = useLang();
  const [collectBill, setCollectBill] = useState<Bill | null>(null);
  const [amount, setAmount] = useState("");

  const month = monthKey();
  const dueBills = useMemo(
    () =>
      state.bills
        .filter((b) => b.month === month)
        .filter((b) => billTotal(b) - billPaid(state, b.id) > 0)
        .sort((a, b) =>
          seatLocation(state, a.seatId).localeCompare(
            seatLocation(state, b.seatId),
            undefined,
            { numeric: true },
          ),
        ),
    [state, month],
  );
  const vacant = state.seats.filter((s) => !s.tenantId).length;

  const openCollect = (bill: Bill) => {
    setCollectBill(bill);
    setAmount(String(Math.max(billTotal(bill) - billPaid(state, bill.id), 0)));
  };

  return (
    <main id="main" className="min-h-screen bg-ground px-5 py-8 text-ink">
      <div className="mx-auto w-full max-w-2xl">
        <div className="flex items-center justify-between">
          <Link href="/">
            <Logo markClassName="h-10 w-10" />
          </Link>
          <LangToggle />
        </div>

        <p className="mt-10 vk-eyebrow">
          {t("caretaker")}
        </p>
        <h1 className="mt-3 vk-h-page">
          {t("caretakerTitle")}
        </h1>
        <p className="mt-2 leading-relaxed text-muted">{t("caretakerNote")}</p>

        <div className="mt-6 grid grid-cols-2 gap-4">
          <div className="vk-card p-5">
            <p className="vk-h-section text-3xl">{dueBills.length}</p>
            <p className="mt-1 text-sm text-muted">{t("dueTenants")}</p>
          </div>
          <div className="vk-card p-5">
            <p className="vk-h-section text-3xl">{vacant}</p>
            <p className="mt-1 text-sm text-muted">{t("vacantSeats")}</p>
          </div>
        </div>

        <div className="mt-6 overflow-hidden vk-card">
          {dueBills.length === 0 ? (
            <p className="px-6 py-10 text-center text-sm text-muted">{t("noDueToday")}</p>
          ) : (
            <div className="divide-y divide-line">
              {dueBills.map((bill) => {
                const tenant = state.tenants.find((x) => x.id === bill.tenantId);
                const due = billTotal(bill) - billPaid(state, bill.id);
                const pendingCash = state.payments.some(
                  (p) => p.billId === bill.id && p.status === "pending" && p.method === "cash",
                );
                if (!tenant) return null;
                return (
                  <div key={bill.id} className="px-5 py-4">
                    <div className="flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-pine">{tenant.name}</p>
                        <p className="truncate text-sm text-muted">
                          {seatLocation(state, bill.seatId)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-pine">{taka(due)}</p>
                        <StatusPill status={billStatus(state, bill)} />
                      </div>
                    </div>
                    {pendingCash ? (
                      <p className="mt-3 vk-panel-mist px-4 py-2.5 text-sm font-medium text-pine">
                        ✓ {t("collectedPending")}
                      </p>
                    ) : (
                      <div className="mt-3 grid grid-cols-3 gap-2">
                        <a
                          href={`tel:${tenant.phone}`}
                          className="rounded-full border border-line px-3 py-2.5 text-center text-sm font-semibold text-pine transition hover:border-jade"
                        >
                          ☎ {t("callWord")}
                        </a>
                        <a
                          href={reminderLink(state, bill, lang)}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-full border border-waborder bg-wawash px-3 py-2.5 text-center text-sm font-semibold text-jade transition hover:border-jade"
                        >
                          WhatsApp
                        </a>
                        <button
                          type="button"
                          onClick={() => openCollect(bill)}
                          className="rounded-full bg-pine px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-jade"
                        >
                          {t("cashCollected")}
                        </button>
                      </div>
                    )}
                    <p className="mt-2 text-xs text-muted">
                      {tenant.phone} · wa.me/{waNumber(tenant.phone)}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {collectBill && (
        <Modal title={t("cashCollected")} onClose={() => setCollectBill(null)}>
          <p className="text-sm text-muted">
            {state.tenants.find((x) => x.id === collectBill.tenantId)?.name} ·{" "}
            {seatLocation(state, collectBill.seatId)}
          </p>
          <div className="mt-4">
            <Field label={t("amountCollected")}>
              <input
                className={inputCls}
                type="number"
                min={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </Field>
          </div>
          <div className="mt-6 flex gap-3">
            <button
              type="button"
              className={`${btnPrimary} flex-1`}
              onClick={() => {
                const amt = Number(amount);
                if (!amt || amt <= 0) return;
                recordPayment({
                  billId: collectBill.id,
                  amount: amt,
                  method: "cash",
                  status: "pending",
                });
                setCollectBill(null);
              }}
            >
              {t("confirmCollected")}
            </button>
            <button type="button" className={btnGhost} onClick={() => setCollectBill(null)}>
              {t("cancel")}
            </button>
          </div>
        </Modal>
      )}
    </main>
  );
}
