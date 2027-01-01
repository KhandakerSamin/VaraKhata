"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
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

/* ------------------------------------------------------------------ */
/* Small local building blocks (overview only)                         */
/* ------------------------------------------------------------------ */

const AVATAR_TONES = [
  "bg-mist text-pine",
  "bg-warnwash text-warnink",
  "bg-infowash text-infoink",
  "bg-wawash text-wa",
  "bg-dangerwash text-dangerink",
];

function initials(name?: string) {
  if (!name) return "?";
  const words = name
    .replace(/^(md\.?|mohammad|muhammad|mst\.?)\s+/i, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "?";
  return words
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
}

function Avatar({ name, size = "md" }: { name?: string; size?: "md" | "lg" }) {
  const tone =
    AVATAR_TONES[
      Math.abs(
        [...(name ?? "?")].reduce((s, ch) => s + ch.charCodeAt(0), 0),
      ) % AVATAR_TONES.length
    ];
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full font-bold ${tone} ${
        size === "lg" ? "h-14 w-14 text-lg" : "h-11 w-11 text-sm"
      }`}
    >
      {initials(name)}
    </span>
  );
}

type IconName =
  | "receipt"
  | "resident"
  | "building"
  | "poster"
  | "remind"
  | "check"
  | "clock"
  | "complaint"
  | "invite";

function Icon({ name, className = "h-6 w-6" }: { name: IconName; className?: string }) {
  const paths: Record<IconName, ReactNode> = {
    receipt: (
      <>
        <path d="M6 3h12v18l-2-1.5L14 21l-2-1.5L10 21l-2-1.5L6 21z" />
        <path d="M9 8h6M9 12h6" />
      </>
    ),
    resident: (
      <>
        <circle cx="10" cy="8" r="3.5" />
        <path d="M4 20c0-3.3 2.7-5 6-5s6 1.7 6 5" />
        <path d="M18.5 5v6M15.5 8h6" />
      </>
    ),
    building: (
      <>
        <path d="M4 21h16M6 21V4h9v17M15 9h3v12" />
        <path d="M9 8h3M9 12h3M9 16h3" />
      </>
    ),
    poster: (
      <>
        <rect x="5" y="3" width="14" height="18" rx="2" />
        <circle cx="12" cy="10" r="2.5" />
        <path d="M8.5 17h7" />
      </>
    ),
    remind: (
      <>
        <path d="M4 5h16v11H9l-5 4z" />
        <path d="M8 9h8M8 12.5h5" />
      </>
    ),
    check: (
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="m8.5 12.5 2.5 2.5 4.5-5" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 7.5V12l3 2" />
      </>
    ),
    complaint: (
      <>
        <path d="M12 4 3.5 19h17z" />
        <path d="M12 10v4M12 16.8v.2" />
      </>
    ),
    invite: (
      <>
        <rect x="3.5" y="6" width="17" height="13" rx="2" />
        <path d="m4 7 8 6 8-6" />
      </>
    ),
  };
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {paths[name]}
    </svg>
  );
}

/** Collection progress ring (SVG arc, animated via dash offset). */
function ProgressRing({ pct, label }: { pct: number; label: string }) {
  const r = 54;
  const c = 2 * Math.PI * r;
  const clamped = Math.min(Math.max(pct, 0), 100);
  return (
    <div
      className="relative h-40 w-40 shrink-0 sm:h-44 sm:w-44"
      role="img"
      aria-label={`${pct}% ${label}`}
    >
      <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
        <circle
          cx="70"
          cy="70"
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="12"
        />
        <circle
          cx="70"
          cy="70"
          r={r}
          fill="none"
          stroke="#5EE2B0"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (clamped / 100) * c}
          className="transition-[stroke-dashoffset] duration-1000 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-4xl font-bold tracking-tight text-white sm:text-[2.75rem]">
          <AnimatedNumber
            value={pct}
            format={(n) => `${Math.round(n)}%`}
          />
        </span>
        <span className="mt-1 px-6 text-xs font-semibold uppercase tracking-[0.14em] text-mint">
          {label}
        </span>
      </div>
    </div>
  );
}

/** Mini trend bars derived from real bills / payments / seats. */
function TrendBars({
  values,
  labels,
  format,
  barClass,
  activeClass,
}: {
  values: number[];
  labels: string[];
  format: (n: number) => string;
  barClass: string;
  activeClass: string;
}) {
  const max = Math.max(...values, 1);
  return (
    <div>
      <div className="flex h-14 items-end gap-1.5" aria-hidden="true">
        {values.map((v, i) => (
          <span
            key={`${labels[i]}-${i}`}
            title={`${labels[i]} · ${format(v)}`}
            className={`min-w-0 flex-1 rounded-t-md transition-all duration-700 ${
              i === values.length - 1 ? activeClass : barClass
            }`}
            style={{
              height: `${v > 0 ? Math.max((v / max) * 100, 10) : 5}%`,
            }}
          />
        ))}
      </div>
      <div className="mt-2 flex items-center justify-between text-[0.68rem] font-semibold uppercase tracking-wide text-muted">
        <span>{labels[0]}</span>
        <span>{labels[labels.length - 1]}</span>
      </div>
    </div>
  );
}

const parseDate = (s: string) =>
  new Date(s.length <= 10 ? `${s}T00:00:00` : s);

function fmtDate(s: string, bn: boolean) {
  const d = parseDate(s);
  if (Number.isNaN(d.getTime())) return s;
  return d.toLocaleDateString(bn ? "bn-BD" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const isoDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;

/* ------------------------------------------------------------------ */
/* Overview                                                            */
/* ------------------------------------------------------------------ */

export default function OverviewPage() {
  const { state, setPaymentStatus, resolveComplaint, dismissOnboarding } =
    useStore();
  const month = monthKey();
  const [payBill, setPayBill] = useState<Bill | null>(null);
  const [bulkRemind, setBulkRemind] = useState(false);
  const [receipt, setReceipt] = useState<Payment | null>(null);
  const { t, lang } = useLang();
  const bn = lang === "bn";

  /* Approved money per bill, computed once for every figure below. */
  const paidByBill = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of state.payments) {
      if (p.status === "approved") {
        map.set(p.billId, (map.get(p.billId) ?? 0) + p.amount);
      }
    }
    return map;
  }, [state.payments]);
  const paidOf = (billId: string) => paidByBill.get(billId) ?? 0;

  const bills = useMemo(
    () => state.bills.filter((b) => b.month === month),
    [state.bills, month],
  );
  const collected = bills.reduce((s, b) => s + paidOf(b.id), 0);
  const expected = bills.reduce((s, b) => s + billTotal(b), 0);
  const outstanding = Math.max(expected - collected, 0);
  const dueBills = bills.filter((b) => billStatus(state, b) !== "paid");
  const overdue = bills.filter((b) => billStatus(state, b) === "overdue");
  const paidCount = bills.length - dueBills.length;
  const vacant = state.seats.filter((s) => !s.tenantId);
  const pending = state.payments.filter((p) => p.status === "pending");
  const openComplaints = state.complaints.filter((c) => c.status === "open");
  const pct = expected ? Math.round((collected / expected) * 100) : 0;

  const dueSorted = [...dueBills].sort(
    (a, b) =>
      billTotal(b) - paidOf(b.id) - (billTotal(a) - paidOf(a.id)),
  );
  const totalDue = dueBills.reduce(
    (s, b) => s + Math.max(billTotal(b) - paidOf(b.id), 0),
    0,
  );

  /* ---------------- trend series: last 6 months, else last 14 days -- */
  const trend = useMemo(() => {
    const now = new Date();
    const monthKeys = Array.from({ length: 6 }, (_, i) =>
      monthKey(new Date(now.getFullYear(), now.getMonth() - (5 - i), 1)),
    );
    const monthsWithBills = new Set(
      state.bills
        .map((b) => b.month)
        .filter((m) => monthKeys.includes(m)),
    );
    const occupiedOn = (iso: string) =>
      new Set(
        state.tenants
          .filter((x) => x.status !== "left" && x.moveIn <= iso)
          .map((x) => x.seatId),
      ).size;

    if (monthsWithBills.size >= 2) {
      const labels = monthKeys.map((key) => {
        const [y, m] = key.split("-").map(Number);
        return new Date(y, m - 1, 1).toLocaleDateString(
          bn ? "bn-BD" : "en-GB",
          { month: "short" },
        );
      });
      const perMonth = monthKeys.map((key) => {
        const mb = state.bills.filter((b) => b.month === key);
        const exp = mb.reduce((s, b) => s + billTotal(b), 0);
        const col = mb.reduce((s, b) => s + (paidByBill.get(b.id) ?? 0), 0);
        const [y, m] = key.split("-").map(Number);
        const monthEnd = isoDay(new Date(y, m, 0));
        return {
          collected: col,
          due: Math.max(exp - col, 0),
          overdue: mb.filter((b) => billStatus(state, b) === "overdue")
            .length,
          vacant: Math.max(state.seats.length - occupiedOn(monthEnd), 0),
        };
      });
      return {
        labels,
        isDaily: false,
        caption: bn ? "গত ৬ মাস" : "Last 6 months",
        collected: perMonth.map((x) => x.collected),
        due: perMonth.map((x) => x.due),
        overdue: perMonth.map((x) => x.overdue),
        vacant: perMonth.map((x) => x.vacant),
      };
    }

    /* Sparse history: this month, day by day (last 14 days). */
    const days = Array.from({ length: 14 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (13 - i));
      return { iso: isoDay(d), label: String(d.getDate()) };
    });
    const approved = state.payments.filter((p) => p.status === "approved");
    const monthBillIds = new Set(bills.map((b) => b.id));
    const overdueIds = new Set(overdue.map((b) => b.id));
    const overdueTotal = overdue.reduce((s, b) => s + billTotal(b), 0);
    const paidUpTo = (iso: string, ids: Set<string>) =>
      approved
        .filter((p) => ids.has(p.billId) && p.date.slice(0, 10) <= iso)
        .reduce((s, p) => s + p.amount, 0);
    return {
      labels: days.map((d) => d.label),
      isDaily: true,
      caption: bn ? "গত ১৪ দিন" : "Last 14 days",
      collected: days.map((d) =>
        approved
          .filter((p) => p.date.slice(0, 10) === d.iso)
          .reduce((s, p) => s + p.amount, 0),
      ),
      due: days.map((d) =>
        Math.max(expected - paidUpTo(d.iso, monthBillIds), 0),
      ),
      overdue: days.map((d) =>
        Math.max(overdueTotal - paidUpTo(d.iso, overdueIds), 0),
      ),
      vacant: days.map((d) =>
        Math.max(state.seats.length - occupiedOn(d.iso), 0),
      ),
    };
    // overdue / bills / expected are derived from state + month above
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, paidByBill, bn, month]);

  const prevCollected = trend.collected[trend.collected.length - 2] ?? 0;
  const collectedDelta =
    !trend.isDaily && prevCollected > 0
      ? Math.round(((collected - prevCollected) / prevCollected) * 100)
      : null;

  const money = (n: number) => taka(Math.round(n));
  const count = (n: number) => String(Math.round(n));

  const stats = [
    {
      label: t("collectedMonth"),
      amount: collected,
      format: money,
      note:
        collectedDelta !== null
          ? `${collectedDelta >= 0 ? "▲" : "▼"} ${Math.abs(collectedDelta)}% ${
              bn ? "আগের মাসের তুলনায়" : "vs last month"
            }`
          : `${taka(expected)} ${t("ofExpected")}`,
      series: trend.collected,
      seriesFormat: money,
      barClass: "bg-jade/25",
      activeClass: "bg-jade",
    },
    {
      label: t("stillDue"),
      amount: dueBills.length,
      format: count,
      note: `${taka(outstanding)} ${t("outstanding")}`,
      series: trend.due,
      seriesFormat: money,
      barClass: "bg-warnink/25",
      activeClass: "bg-warnink",
    },
    {
      label: t("overdue"),
      amount: overdue.length,
      format: count,
      note: t("pastDeadline"),
      series: trend.overdue,
      // Daily fallback tracks overdue taka remaining; monthly counts bills.
      seriesFormat: trend.isDaily ? money : count,
      barClass: "bg-danger/25",
      activeClass: "bg-danger",
    },
    {
      label: t("vacantSeats"),
      amount: vacant.length,
      format: count,
      note: `${state.seats.length} ${t("totalSeats")}`,
      series: trend.vacant,
      seriesFormat: count,
      barClass: "bg-pine/20",
      activeClass: "bg-pine",
    },
  ];

  /* ------------------------------ onboarding ----------------------- */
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

  /* ------------------------------ quick actions -------------------- */
  const quickActions: {
    key: string;
    label: string;
    sub: string;
    icon: IconName;
    href?: string;
    onClick?: () => void;
    disabled?: boolean;
  }[] = [
    {
      key: "bills",
      label: t("generateBills"),
      sub: bn ? "এ মাসের ভাড়ার বিল" : "This month’s rent bills",
      icon: "receipt",
      href: "/dashboard/collections",
    },
    {
      key: "resident",
      label: t("addTenant"),
      sub: bn
        ? `${vacant.length}টি খালি সিট আছে`
        : `${vacant.length} vacant seat${vacant.length === 1 ? "" : "s"}`,
      icon: "resident",
      href: "/dashboard/tenants",
    },
    {
      key: "building",
      label: t("addBuilding"),
      sub: bn
        ? `এখন ${state.buildings.length}টি ভবন`
        : `${state.buildings.length} building${state.buildings.length === 1 ? "" : "s"} now`,
      icon: "building",
      href: "/dashboard/buildings",
    },
    {
      key: "poster",
      label: bn ? "পাইলট পোস্টার" : "Pilot poster",
      sub: bn ? "বিল্ডিং কোডের পোস্টার ছাপান" : "Print the building-code poster",
      icon: "poster",
      href: "/dashboard/pilot",
    },
    {
      key: "remind",
      label: t("remindAll"),
      sub:
        dueBills.length > 0
          ? bn
            ? `${dueBills.length} জন বাসিন্দা বাকি`
            : `${dueBills.length} resident${dueBills.length === 1 ? "" : "s"} still due`
          : t("everyonePaid"),
      icon: "remind",
      onClick: () => setBulkRemind(true),
      disabled: dueBills.length === 0,
    },
  ];

  /* ------------------------------ buildings ------------------------ */
  const buildingCards = state.buildings.map((building) => {
    const roomIds = new Set(
      state.rooms.filter((r) => r.buildingId === building.id).map((r) => r.id),
    );
    const seats = state.seats.filter((s) => roomIds.has(s.roomId));
    const occupied = seats.filter((s) => s.tenantId).length;
    const bb = bills.filter((b) => b.buildingId === building.id);
    const bExpected = bb.reduce((s, b) => s + billTotal(b), 0);
    const bCollected = bb.reduce((s, b) => s + paidOf(b.id), 0);
    return {
      building,
      seats: seats.length,
      occupied,
      vacant: seats.length - occupied,
      occupancyPct: seats.length
        ? Math.round((occupied / seats.length) * 100)
        : 0,
      expected: bExpected,
      collected: bCollected,
      due: Math.max(bExpected - bCollected, 0),
      collectedPct: bExpected
        ? Math.round((bCollected / bExpected) * 100)
        : 0,
    };
  });

  /* ------------------------------ recent activity ------------------ */
  type Activity = {
    id: string;
    date: string;
    icon: IconName;
    tone: string;
    title: string;
    meta: string;
    amount?: number;
  };
  const activity: Activity[] = [
    ...state.payments.map((p): Activity => {
      const bill = state.bills.find((b) => b.id === p.billId);
      const tenant = bill
        ? state.tenants.find((x) => x.id === bill.tenantId)
        : undefined;
      const method = p.method === "bkash" ? "bKash" : p.method;
      return {
        id: `pay-${p.id}`,
        date: p.date,
        icon: p.status === "pending" ? "clock" : "check",
        tone:
          p.status === "pending"
            ? "bg-infowash text-infoink"
            : "bg-mist text-jade",
        title:
          p.status === "pending"
            ? bn
              ? `${tenant?.name ?? "বাসিন্দা"} পেমেন্ট জমা দিয়েছেন`
              : `${tenant?.name ?? "Resident"} submitted a payment`
            : bn
              ? `${tenant?.name ?? "বাসিন্দা"} ভাড়া পরিশোধ করেছেন`
              : `${tenant?.name ?? "Resident"} paid rent`,
        meta: `${bill ? seatLocation(state, bill.seatId) : ""} · ${method}${
          p.trxId ? ` · TrxID ${p.trxId}` : ""
        }`,
        amount: p.amount,
      };
    }),
    ...state.complaints.map((c): Activity => {
      const tenant = state.tenants.find((x) => x.id === c.tenantId);
      return {
        id: `complaint-${c.id}`,
        date: c.date,
        icon: "complaint",
        tone: "bg-warnwash text-warnink",
        title: c.text,
        meta: `${tenant?.name ?? ""}${
          tenant ? ` · ${seatLocation(state, tenant.seatId)}` : ""
        } · ${
          c.status === "open"
            ? bn
              ? "খোলা অভিযোগ"
              : "Open complaint"
            : bn
              ? "সমাধান হয়েছে"
              : "Resolved"
        }`,
      };
    }),
    ...state.invites.map((inv): Activity => {
      const name = inv.submission?.name;
      const title = name
        ? bn
          ? `${name} বাসিন্দার তথ্য জমা দিয়েছেন`
          : `${name} submitted resident details`
        : inv.status === "used"
          ? bn
            ? "আমন্ত্রণ ব্যবহার হয়েছে"
            : "Resident invite used"
          : inv.status === "rejected"
            ? bn
              ? "আমন্ত্রণ প্রত্যাখ্যান হয়েছে"
              : "Resident invite rejected"
            : bn
              ? "বাসিন্দার আমন্ত্রণ তৈরি হয়েছে"
              : "Resident invite created";
      return {
        id: `invite-${inv.id}`,
        date: inv.createdAt,
        icon: "invite",
        tone: "bg-wawash text-wa",
        title,
        meta: seatLocation(state, inv.seatId),
      };
    }),
  ]
    .sort((a, b) => parseDate(b.date).getTime() - parseDate(a.date).getTime())
    .slice(0, 12);

  const heroRows: { label: string; value: ReactNode }[] = [
    {
      label: bn ? "প্রত্যাশিত" : "Expected",
      value: taka(expected),
    },
    {
      label: t("stillDue"),
      value: taka(outstanding),
    },
    {
      label: bn ? "সম্পূর্ণ পরিশোধিত বিল" : "Bills fully paid",
      value: `${paidCount}/${bills.length}`,
    },
    {
      label: t("overdue"),
      value: String(overdue.length),
    },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 sm:py-12">
      {/* ------------------------------ header ------------------------------ */}
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="min-w-0">
          <p className="vk-eyebrow">
            {monthLabel(month)} ·{" "}
            {bn ? "ব্যবস্থাপক সারসংক্ষেপ" : "Manager overview"}
          </p>
          <h1 className="vk-h-page mt-3 text-4xl sm:text-5xl">
            {t("overview")}
          </h1>
          <p className="mt-3 max-w-2xl text-base text-muted">
            {state.buildings.length > 0
              ? state.buildings
                  .map((b) => `${b.name}, ${b.area}`)
                  .join(" · ")
              : bn
                ? "শুরু করতে প্রথম ভবনটি যোগ করুন।"
                : "Add your first building to get started."}
          </p>
        </div>
        <Link href="/dashboard/collections" className={`${btnPrimary} px-6 py-3 text-base`}>
          {t("openCollections")}
        </Link>
      </div>

      {/* ------------------------------ hero band ------------------------------ */}
      <section className="relative mt-10 overflow-hidden rounded-[1.75rem] bg-pine p-6 text-white shadow-pop sm:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border border-mint/15"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full border border-mint/20"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 left-1/3 h-64 w-64 rounded-full border border-white/10"
        />
        <div className="relative grid items-center gap-10 lg:grid-cols-[1.45fr_auto_1fr]">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-mint">
              {monthLabel(month)}
            </p>
            <p className="mt-4 text-base font-semibold text-white/80">
              {t("collectedMonth")}
            </p>
            <p className="mt-2 font-display text-5xl font-semibold leading-none tracking-tight sm:text-6xl xl:text-7xl">
              <AnimatedNumber value={collected} format={money} />
            </p>
            <p className="mt-4 text-base text-white/75">
              {taka(expected)} {t("ofExpected")} · {taka(outstanding)}{" "}
              {t("outstanding")}
            </p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <span className="rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white">
                {dueBills.length} {t("tenantsToCollect")}
              </span>
              <span className="rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white">
                {vacant.length} {t("vacantSeats")}
              </span>
              {bills.length === 0 && (
                <Link
                  href="/dashboard/collections"
                  className="rounded-full bg-mint px-4 py-2 text-sm font-bold text-pine transition hover:bg-white"
                >
                  {t("generateBills")} →
                </Link>
              )}
            </div>
          </div>

          <div className="justify-self-start lg:justify-self-center">
            <ProgressRing pct={pct} label={t("collected")} />
          </div>

          <dl className="min-w-0 divide-y divide-white/10">
            {heroRows.map((row) => (
              <div
                key={row.label}
                className="flex items-baseline justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
              >
                <dt className="text-sm font-semibold text-white/70">
                  {row.label}
                </dt>
                <dd className="tabular text-xl font-bold text-white">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
        {/* Month progress, full width under the hero figures */}
        <div className="relative mt-10">
          <div className="flex items-center justify-between text-sm">
            <p className="font-semibold text-white/85">{t("monthProgress")}</p>
            <span className="font-bold text-mint">
              {pct}% {t("collected")}
            </span>
          </div>
          <div
            className="mt-3 h-3 overflow-hidden rounded-full bg-white/15"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={t("monthProgress")}
          >
            <div
              className="h-full rounded-full bg-mint transition-all duration-1000 ease-out"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </section>

      {/* ------------------------------ quick actions ------------------------------ */}
      <nav
        aria-label={bn ? "দ্রুত কাজ" : "Quick actions"}
        className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5"
      >
        {quickActions.map((action) => {
          const inner = (
            <>
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mist text-jade transition group-hover:bg-pine group-hover:text-mint">
                <Icon name={action.icon} />
              </span>
              <span className="mt-4 block text-base font-bold leading-snug text-pine">
                {action.label}
              </span>
              <span className="mt-1 block text-sm leading-snug text-muted">
                {action.sub}
              </span>
            </>
          );
          const cls =
            "group vk-card vk-card-hover block p-5 text-left disabled:cursor-not-allowed disabled:opacity-50";
          return action.href ? (
            <Link key={action.key} href={action.href} className={cls}>
              {inner}
            </Link>
          ) : (
            <button
              key={action.key}
              type="button"
              onClick={action.onClick}
              disabled={action.disabled}
              className={cls}
            >
              {inner}
            </button>
          );
        })}
      </nav>

      {/* ------------------------------ onboarding ------------------------------ */}
      {!state.onboardingDismissed && (
        <section className="vk-card mt-10 overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-3 px-6 pt-6 sm:px-8 sm:pt-8">
            <div className="min-w-0">
              <h2 className="vk-h-section text-2xl sm:text-3xl">
                {t("onboardingTitle")}
              </h2>
              <p className="mt-1.5 text-base text-muted">
                {onboardingComplete
                  ? `${t("doneWord")} · ${onboardingDone}/${onboardingSteps.length}`
                  : t("onboardingNote")}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="vk-pill vk-pill-ok">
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
          <div className="px-6 pt-5 sm:px-8">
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
          <ol className="divide-y divide-line px-3 py-3 sm:px-4">
            {onboardingSteps.map((step, i) => (
              <li key={step.label}>
                <Link
                  href={step.href}
                  className="flex items-center gap-3.5 rounded-2xl px-4 py-4 text-base transition hover:bg-mist/60"
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                      step.done
                        ? "bg-jade text-white"
                        : "border border-line bg-mist text-pine"
                    }`}
                  >
                    {step.done ? "✓" : i + 1}
                  </span>
                  <span
                    className={`min-w-0 flex-1 font-semibold ${
                      step.done
                        ? "text-muted line-through decoration-jade/60"
                        : "text-pine"
                    }`}
                  >
                    {step.label}
                  </span>
                  {step.done ? (
                    <span className="shrink-0 rounded-full bg-mist px-3 py-1 text-xs font-semibold text-jade">
                      {t("doneWord")}
                    </span>
                  ) : (
                    <span
                      aria-hidden="true"
                      className="shrink-0 font-semibold text-jade"
                    >
                      →
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* ------------------------------ stat cards ------------------------------ */}
      <div className="vk-stagger mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <article key={stat.label} className="vk-card p-6">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">
              {stat.label}
            </p>
            <p className="mt-3 text-4xl font-bold tracking-tight text-pine">
              <AnimatedNumber value={stat.amount} format={stat.format} />
            </p>
            <p className="mt-2 min-h-5 text-sm font-medium text-muted">
              {stat.note}
            </p>
            <div className="mt-5 border-t border-line pt-4">
              <TrendBars
                values={stat.series}
                labels={trend.labels}
                format={stat.seriesFormat}
                barClass={stat.barClass}
                activeClass={stat.activeClass}
              />
              <p className="mt-2 text-xs font-semibold text-muted">
                {trend.caption}
              </p>
            </div>
          </article>
        ))}
      </div>

      {/* ------------------------------ buildings ------------------------------ */}
      <section className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="vk-eyebrow">{monthLabel(month)}</p>
            <h2 className="vk-h-section mt-2 text-3xl">
              {bn ? "আপনার ভবনসমূহ" : "Your buildings"}
            </h2>
          </div>
          <Link
            href="/dashboard/buildings"
            className="text-base font-semibold text-jade hover:text-pine"
          >
            {bn ? "ভবন পরিচালনা করুন →" : "Manage buildings →"}
          </Link>
        </div>

        {buildingCards.length === 0 ? (
          <div className="vk-empty mt-6 p-10 text-base">
            <p>
              {bn
                ? "এখনো কোনো ভবন নেই। প্রথম ভবনটি যোগ করে শুরু করুন।"
                : "No buildings yet. Add your first building to get started."}
            </p>
            <Link href="/dashboard/buildings" className={`${btnPrimary} mt-5`}>
              {t("addBuilding")}
            </Link>
          </div>
        ) : (
          <div className="vk-stagger mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {buildingCards.map((card) => (
              <Link
                key={card.building.id}
                href="/dashboard/buildings"
                className="vk-card vk-card-hover block p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-2xl font-semibold text-pine">
                      {card.building.name}
                    </h3>
                    <p className="mt-1 truncate text-sm text-muted">
                      {card.building.area}
                      {card.building.address
                        ? ` · ${card.building.address}`
                        : ""}
                    </p>
                  </div>
                  {card.building.joinCode && (
                    <span className="shrink-0 rounded-full bg-mist px-3 py-1.5 text-xs font-bold tracking-[0.12em] text-pine">
                      {card.building.joinCode}
                    </span>
                  )}
                </div>

                <div className="mt-6">
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="font-semibold text-pine">
                      {bn ? "বাসিন্দা আছে" : "Occupancy"}
                    </span>
                    <span className="tabular font-bold text-pine">
                      {card.occupied}/{card.seats}{" "}
                      <span className="font-semibold text-muted">
                        {bn ? "সিট" : "seats"} · {card.occupancyPct}%
                      </span>
                    </span>
                  </div>
                  <div
                    className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-ground"
                    role="progressbar"
                    aria-valuenow={card.occupancyPct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${card.building.name} ${
                      bn ? "বাসিন্দা আছে" : "occupancy"
                    }`}
                  >
                    <div
                      className="h-full rounded-full bg-jade transition-all duration-1000 ease-out"
                      style={{ width: `${card.occupancyPct}%` }}
                    />
                  </div>
                  <p className="mt-2 text-sm text-muted">
                    {card.vacant} {t("vacantSeats")}
                  </p>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-5">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
                      {t("collected")}
                    </p>
                    <p className="tabular mt-1.5 text-2xl font-bold text-pine">
                      {taka(card.collected)}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-jade">
                      {card.collectedPct}% {t("ofExpected")}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
                      {t("stillDue")}
                    </p>
                    <p
                      className={`tabular mt-1.5 text-2xl font-bold ${
                        card.due > 0 ? "text-warnink" : "text-pine"
                      }`}
                    >
                      {taka(card.due)}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-muted">
                      {taka(card.expected)} {t("ofExpected")}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* ------------------------------ due + activity ------------------------------ */}
      <div className="mt-12 grid items-start gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="min-w-0 space-y-6">
          {/* Pending TrxID approvals */}
          {pending.length > 0 && (
            <section className="vk-card overflow-hidden">
              <div className="border-b border-line px-6 py-6 sm:px-8">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="vk-h-section text-2xl sm:text-3xl">
                    {t("waitingApproval")}
                  </h2>
                  <span className="vk-pill vk-pill-info">{pending.length}</span>
                </div>
                <p className="mt-1.5 text-base text-muted">
                  {t("waitingApprovalNote")}
                </p>
              </div>
              <div className="divide-y divide-line">
                {pending.map((p) => {
                  const bill = state.bills.find((b) => b.id === p.billId);
                  const tenant = bill
                    ? state.tenants.find((x) => x.id === bill.tenantId)
                    : undefined;
                  return (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center gap-4 px-6 py-5 sm:px-8"
                    >
                      <Avatar name={tenant?.name} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-base font-bold text-pine">
                          {tenant?.name}
                        </p>
                        <p className="truncate text-sm text-muted">
                          {bill ? seatLocation(state, bill.seatId) : ""} ·{" "}
                          {p.method === "bkash" ? "bKash" : p.method}
                          {p.trxId ? ` · TrxID ${p.trxId}` : ""} ·{" "}
                          {fmtDate(p.date, bn)}
                        </p>
                      </div>
                      <span className="tabular text-xl font-bold text-pine">
                        {taka(p.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentStatus(p.id, "approved");
                          setReceipt({ ...p, status: "approved" });
                        }}
                        className="vk-btn vk-btn-jade vk-btn-sm"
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
            </section>
          )}

          {/* Due list */}
          <section className="vk-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line px-6 py-6 sm:px-8">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="vk-h-section text-2xl sm:text-3xl">
                    {t("dueList")}
                  </h2>
                  {dueBills.length > 0 && (
                    <span className="vk-pill vk-pill-warn">
                      {taka(totalDue)} {t("due")}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-base text-muted">
                  {dueBills.length} {t("tenantsToCollect")}
                  {dueBills.length > 10
                    ? bn
                      ? ` · সবচেয়ে বড় ${10}টি বকেয়া দেখানো হচ্ছে`
                      : ` · showing the 10 largest dues`
                    : ""}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {dueBills.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setBulkRemind(true)}
                    className="rounded-full border border-waborder bg-wawash px-5 py-2.5 text-sm font-bold text-jade transition hover:border-jade"
                  >
                    {t("remindAll")}
                  </button>
                )}
                <Link
                  href="/dashboard/collections"
                  className="text-base font-semibold text-jade hover:text-pine"
                >
                  {t("seeAllBills")}
                </Link>
              </div>
            </div>
            {dueSorted.length === 0 ? (
              <p className="px-6 py-14 text-center text-base font-medium text-muted">
                {t("everyonePaid")}
              </p>
            ) : (
              <div className="divide-y divide-line">
                {dueSorted.slice(0, 10).map((bill) => {
                  const tenant = state.tenants.find(
                    (x) => x.id === bill.tenantId,
                  );
                  const due = Math.max(billTotal(bill) - paidOf(bill.id), 0);
                  return (
                    <div
                      key={bill.id}
                      className="flex flex-wrap items-center gap-4 px-6 py-5 transition hover:bg-mist/40 sm:px-8"
                    >
                      <Avatar name={tenant?.name} size="lg" />
                      <div className="min-w-0 flex-1 basis-48">
                        <p className="truncate text-lg font-bold text-pine">
                          {tenant?.name}
                        </p>
                        <p className="truncate text-sm text-muted">
                          {seatLocation(state, bill.seatId)} · {tenant?.phone}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="tabular text-2xl font-extrabold tracking-tight text-pine">
                          {taka(due)}
                        </p>
                        <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
                          {t("due")}
                        </p>
                      </div>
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
          </section>

          {/* Complaints */}
          {openComplaints.length > 0 && (
            <section className="vk-card overflow-hidden">
              <div className="border-b border-line px-6 py-6 sm:px-8">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="vk-h-section text-2xl sm:text-3xl">
                    {t("openComplaints")}
                  </h2>
                  <span className="vk-pill vk-pill-warn">
                    {openComplaints.length}
                  </span>
                </div>
              </div>
              <div className="divide-y divide-line">
                {openComplaints.map((c) => {
                  const tenant = state.tenants.find(
                    (x) => x.id === c.tenantId,
                  );
                  return (
                    <div
                      key={c.id}
                      className="flex flex-wrap items-center gap-4 px-6 py-5 sm:px-8"
                    >
                      <Avatar name={tenant?.name} />
                      <div className="min-w-0 flex-1">
                        <p className="text-base font-medium text-ink">
                          {c.text}
                        </p>
                        <p className="mt-1 text-sm text-muted">
                          {tenant?.name} ·{" "}
                          {tenant ? seatLocation(state, tenant.seatId) : ""} ·{" "}
                          {fmtDate(c.date, bn)}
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
            </section>
          )}
        </div>

        {/* Recent activity */}
        <section className="vk-card min-w-0 overflow-hidden xl:sticky xl:top-6">
          <div className="border-b border-line px-6 py-6 sm:px-8">
            <h2 className="vk-h-section text-2xl sm:text-3xl">
              {bn ? "সাম্প্রতিক কার্যকলাপ" : "Recent activity"}
            </h2>
            <p className="mt-1.5 text-base text-muted">
              {bn
                ? "পেমেন্ট, অভিযোগ ও বাসিন্দার আমন্ত্রণ"
                : "Payments, complaints and resident invites"}
            </p>
          </div>
          {activity.length === 0 ? (
            <p className="px-6 py-12 text-center text-base text-muted sm:px-8">
              {bn
                ? "এখনো কোনো কার্যকলাপ নেই।"
                : "No activity yet. Payments, complaints and invites will appear here."}
            </p>
          ) : (
            <ol className="relative px-6 py-4 sm:px-8">
              <span
                aria-hidden="true"
                className="absolute bottom-8 left-[2.65rem] top-8 w-px bg-line sm:left-[3.15rem]"
              />
              {activity.map((item) => (
                <li key={item.id} className="relative flex gap-4 py-3.5">
                  <span
                    className={`relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full ring-4 ring-white ${item.tone}`}
                  >
                    <Icon name={item.icon} className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="min-w-0 text-base font-semibold leading-snug text-pine">
                        {item.title}
                      </p>
                      {item.amount !== undefined && (
                        <span className="tabular shrink-0 text-base font-bold text-pine">
                          {taka(item.amount)}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 truncate text-sm text-muted">
                      {item.meta}
                    </p>
                    <p className="mt-0.5 text-xs font-semibold uppercase tracking-wide text-muted">
                      {fmtDate(item.date, bn)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      {/* Announcement composer */}
      <div className="mt-6">
        <AnnouncementComposer />
      </div>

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
