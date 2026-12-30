"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import Logo from "@/components/Logo";
import { useLang, type DictKey } from "@/lib/i18n";
import { reminderLink } from "@/lib/whatsapp";
import {
  billPaid,
  monthLabel,
  billStatus,
  billTotal,
  seatLocation,
  taka,
  useStore,
  type Bill,
  type BillStatus,
  type Payment,
  type PaymentMethod,
} from "@/lib/store";

export const inputCls =
  "w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-jade focus:ring-2 focus:ring-mint/40";
export const labelCls = "mb-1.5 block text-xs font-semibold text-muted";
export const btnPrimary =
  "rounded-full bg-pine px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-jade disabled:opacity-50";
export const btnGhost =
  "rounded-full border border-line bg-white px-5 py-2.5 text-sm font-semibold text-pine transition hover:border-jade disabled:opacity-50";

export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className={labelCls}>{label}</span>
      {children}
    </label>
  );
}

export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-pine/50 p-0 sm:items-center sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-6 shadow-soft sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <h3 id={titleId} className="font-display text-2xl font-semibold text-pine">{title}</h3>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-muted transition hover:border-jade hover:text-pine"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

const PILL: Record<BillStatus, string> = {
  paid: "bg-mist text-pine",
  partial: "bg-[#F7ECD2] text-[#7A5A12]",
  due: "bg-[#F7ECD2] text-[#7A5A12]",
  overdue: "bg-[#FBE9E7] text-[#93302A]",
  pending: "bg-[#E4EBFB] text-[#2B4A8C]",
};
const PILL_LABEL: Record<BillStatus, DictKey> = {
  paid: "paid",
  partial: "partPaid",
  due: "statusDue",
  overdue: "statusOverdue",
  pending: "trxPending",
};

export function StatusPill({ status }: { status: BillStatus }) {
  const { t } = useLang();
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${PILL[status]}`}
    >
      {t(PILL_LABEL[status])}
    </span>
  );
}

/** One-tap WhatsApp reminder for a due bill. */
export function RemindButton({ bill }: { bill: Bill }) {
  const { state } = useStore();
  const { lang, t } = useLang();
  return (
    <a
      href={reminderLink(state, bill, lang)}
      target="_blank"
      rel="noreferrer"
      className="rounded-full border border-[#BFE6D2] bg-[#EAF7F0] px-4 py-2 text-sm font-semibold text-[#0B7558] transition hover:border-jade"
    >
      {t("remind")}
    </a>
  );
}

/** Bulk remind: a list where each resident is one tap into WhatsApp. */
export function BulkRemindModal({
  bills,
  onClose,
}: {
  bills: Bill[];
  onClose: () => void;
}) {
  const { state } = useStore();
  const { lang, t } = useLang();
  return (
    <Modal title={t("remindAll")} onClose={onClose}>
      <p className="text-sm leading-relaxed text-muted">{t("bulkRemindNote")}</p>
      <div className="mt-4 divide-y divide-line rounded-2xl border border-line">
        {bills.map((bill) => {
          const tenant = state.tenants.find((x) => x.id === bill.tenantId);
          const due = Math.max(billTotal(bill) - billPaid(state, bill.id), 0);
          return (
            <a
              key={bill.id}
              href={reminderLink(state, bill, lang)}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 px-4 py-3 text-sm transition hover:bg-stone"
            >
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-pine">{tenant?.name}</span>
                <span className="block truncate text-muted">
                  {seatLocation(state, bill.seatId)} · {tenant?.phone}
                </span>
              </span>
              <span className="font-semibold text-pine">{taka(due)}</span>
              <span className="rounded-full bg-[#EAF7F0] px-3 py-1.5 text-xs font-semibold text-[#0B7558]">
                WhatsApp →
              </span>
            </a>
          );
        })}
      </div>
    </Modal>
  );
}

/** Printable rent receipt for an approved payment. */
export function ReceiptModal({
  payment,
  onClose,
}: {
  payment: Payment;
  onClose: () => void;
}) {
  const { state } = useStore();
  const { t } = useLang();
  const bill = state.bills.find((b) => b.id === payment.billId);
  const tenant = bill && state.tenants.find((x) => x.id === bill.tenantId);
  const rows: [string, string][] = [
    [t("tenant"), tenant?.name ?? "—"],
    [t("roomSeat"), bill ? seatLocation(state, bill.seatId) : "—"],
    [t("month"), bill ? monthLabel(bill.month) : "—"],
    [t("amountReceived"), taka(payment.amount)],
    [t("method"), payment.method === "bkash" ? "bKash" : payment.method],
    ...(payment.trxId ? [["TrxID", payment.trxId] as [string, string]] : []),
    [t("date"), payment.date],
  ];
  return (
    <Modal title={t("rentReceipt")} onClose={onClose}>
      <div id="receipt" className="rounded-2xl border border-line bg-white p-6">
        <div className="flex items-center justify-between border-b border-line pb-4">
          <Logo markClassName="h-10 w-10" />
          <span className="rounded-full bg-mist px-3 py-1 text-xs font-semibold text-pine">
            {t("paid")}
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
        <p className="mt-5 border-t border-line pt-4 text-center text-sm text-muted">
          {t("thankYou")}
        </p>
      </div>
      <div className="mt-5 flex gap-3 print:hidden">
        <button
          type="button"
          className={`${btnPrimary} flex-1`}
          onClick={() => window.print()}
        >
          {t("printReceipt")}
        </button>
        <button type="button" className={btnGhost} onClick={onClose}>
          {t("close")}
        </button>
      </div>
    </Modal>
  );
}

/** Record a payment against a bill — full or partial, bKash/cash/bank. */
export function PaymentModal({
  bill,
  onClose,
}: {
  bill: Bill;
  onClose: () => void;
}) {
  const { state, recordPayment } = useStore();
  const tenant = state.tenants.find((t) => t.id === bill.tenantId);
  const due = billTotal(bill) - billPaid(state, bill.id);
  const [amount, setAmount] = useState(String(Math.max(due, 0)));
  const [method, setMethod] = useState<PaymentMethod>("bkash");
  const [trxId, setTrxId] = useState("");
  const [pending, setPending] = useState(false);
  const [receipt, setReceipt] = useState<Payment | null>(null);
  const { t } = useLang();

  const submit = () => {
    const amt = Number(amount);
    if (!amt || amt <= 0) return;
    const payment = recordPayment({
      billId: bill.id,
      amount: amt,
      method,
      trxId: method === "bkash" && trxId.trim() ? trxId.trim() : undefined,
      status: pending ? "pending" : "approved",
    });
    if (pending) onClose();
    else setReceipt(payment);
  };

  if (receipt) return <ReceiptModal payment={receipt} onClose={onClose} />;

  return (
    <Modal title={t("recordPayment")} onClose={onClose}>
      <div className="rounded-2xl bg-stone p-4 text-sm">
        <p className="font-semibold text-pine">{tenant?.name}</p>
        <p className="mt-0.5 text-muted">{seatLocation(state, bill.seatId)}</p>
        <div className="mt-3 space-y-1 text-muted">
          <p className="flex justify-between">
            <span>{t("rentWord")}</span>
            <span>{taka(bill.rent)}</span>
          </p>
          {bill.utility > 0 && (
            <p className="flex justify-between">
              <span>{t("utilityWord")}</span>
              <span>{taka(bill.utility)}</span>
            </p>
          )}
          {bill.lateFee > 0 && !bill.lateFeeWaived && (
            <p className="flex justify-between">
              <span>{t("lateFee")}</span>
              <span>{taka(bill.lateFee)}</span>
            </p>
          )}
          <p className="flex justify-between border-t border-line pt-1.5 font-semibold text-pine">
            <span>{t("dueNow")}</span>
            <span>{taka(Math.max(due, 0))}</span>
          </p>
        </div>
      </div>

      <div className="mt-5 space-y-4">
        <Field label={t("amountReceivedTaka")}>
          <input
            className={inputCls}
            type="number"
            min={1}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </Field>
        <Field label={t("method")}>
          <div className="grid grid-cols-3 gap-2">
            {(["bkash", "cash", "bank"] as PaymentMethod[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMethod(m)}
                className={`rounded-xl border px-3 py-2.5 text-sm font-semibold capitalize transition ${
                  method === m
                    ? "border-pine bg-pine text-white"
                    : "border-line bg-white text-pine hover:border-jade"
                }`}
              >
                {m === "bkash" ? "bKash" : t(m === "cash" ? "cash" : "bank")}
              </button>
            ))}
          </div>
        </Field>
        {method === "bkash" && (
          <Field label={t("trxOptional")}>
            <input
              className={inputCls}
              placeholder="e.g. 9HX7K2LMNP"
              value={trxId}
              onChange={(e) => setTrxId(e.target.value)}
            />
          </Field>
        )}
        <label className="flex items-center gap-2.5 text-sm text-muted">
          <input
            type="checkbox"
            checked={pending}
            onChange={(e) => setPending(e.target.checked)}
            className="h-4 w-4 accent-[#0B7558]"
          />
          {t("needsApprovalCheck")}
        </label>
      </div>

      <div className="mt-6 flex gap-3">
        <button type="button" className={`${btnPrimary} flex-1`} onClick={submit}>
          {t("savePayment")}
        </button>
        <button type="button" className={btnGhost} onClick={onClose}>
          {t("cancel")}
        </button>
      </div>
    </Modal>
  );
}

export { billStatus };
