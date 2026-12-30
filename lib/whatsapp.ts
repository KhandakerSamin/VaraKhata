import {
  billPaid,
  billTotal,
  monthLabel,
  seatLocation,
  taka,
  type Bill,
  type State,
} from "./store";
import type { Lang } from "./i18n";

/** Normalise a Bangladeshi number for wa.me: 017… -> 88017… */
export function waNumber(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("880")) return digits;
  if (digits.startsWith("0")) return "88" + digits;
  return digits;
}

export function reminderMessage(state: State, bill: Bill, lang: Lang) {
  const tenant = state.tenants.find((t) => t.id === bill.tenantId);
  const building = state.buildings.find((b) => b.id === bill.buildingId);
  const due = Math.max(billTotal(bill) - billPaid(state, bill.id), 0);
  const place = seatLocation(state, bill.seatId);
  const deadline = building
    ? `${building.deadlineDay} ${monthLabel(bill.month)}`
    : monthLabel(bill.month);
  const bkash = building?.bkashNumber;

  if (lang === "bn") {
    return [
      `আসসালামু আলাইকুম ${tenant?.name ?? ""},`,
      `${place}-এর ${monthLabel(bill.month)} মাসের ভাড়া বাবদ ${taka(due)} বাকি আছে।`,
      `অনুগ্রহ করে ${deadline}-এর মধ্যে পরিশোধ করবেন।`,
      bkash ? `bKash (Send Money): ${bkash} — পাঠিয়ে TrxID টি জানাবেন।` : "",
      `ধন্যবাদ। — VaraKhata`,
    ]
      .filter(Boolean)
      .join("\n");
  }
  return [
    `Assalamu alaikum ${tenant?.name ?? ""},`,
    `Your rent for ${place} (${monthLabel(bill.month)}) has ${taka(due)} still due.`,
    `Please pay by ${deadline}.`,
    bkash ? `bKash (Send Money): ${bkash} — please share the TrxID after sending.` : "",
    `Thank you. — VaraKhata`,
  ]
    .filter(Boolean)
    .join("\n");
}

export function reminderLink(state: State, bill: Bill, lang: Lang) {
  const tenant = state.tenants.find((t) => t.id === bill.tenantId);
  if (!tenant) return "#";
  return `https://wa.me/${waNumber(tenant.phone)}?text=${encodeURIComponent(
    reminderMessage(state, bill, lang),
  )}`;
}
