/**
 * VaraKhata pure calculations — no React, no storage.
 * Kept separate from the store so the money rules are unit-testable.
 */

/** Format whole taka with lakh-style grouping: 255000 -> "৳2,55,000". */
export const taka = (n: number) => "৳" + Math.round(n).toLocaleString("en-IN");

/** Normalise a Bangladeshi number for wa.me: 017… -> 88017… */
export function waNumber(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("880")) return digits;
  if (digits.startsWith("0")) return "88" + digits;
  return digits;
}

/** Seat rent when a room rent is divided across seats (whole taka). */
export function seatRentFromRoom(roomRent: number, seats: number) {
  return Math.round(roomRent / Math.max(1, seats));
}

/** One seat's share of a room's meter amount (whole taka). */
export function meterShare(units: number, ratePerUnit: number, billedSeats: number) {
  return Math.round((units * ratePerUnit) / Math.max(1, billedSeats));
}

export function billTotalParts(parts: {
  rent: number;
  utility: number;
  lateFee: number;
  lateFeeWaived: boolean;
}) {
  return parts.rent + parts.utility + (parts.lateFeeWaived ? 0 : parts.lateFee);
}

export type BillStatusCalc = "paid" | "partial" | "due" | "overdue" | "pending";

/** Deadline end-of-day for a bill month ("2027-01") and deadline day. */
export function deadlineDate(month: string, deadlineDay: number) {
  const [y, m] = month.split("-").map(Number);
  return new Date(y, m - 1, deadlineDay, 23, 59);
}

export function billStatusCalc(input: {
  total: number;
  paid: number;
  hasPending: boolean;
  month: string;
  deadlineDay: number;
  now?: Date;
}): BillStatusCalc {
  if (input.paid >= input.total) return "paid";
  if (input.hasPending) return "pending";
  if (input.paid > 0) return "partial";
  const now = input.now ?? new Date();
  return now > deadlineDate(input.month, input.deadlineDay) ? "overdue" : "due";
}

/**
 * Late fee to apply to a bill, or 0 when none applies:
 * already charged/waived, fee disabled, bill fully paid, or deadline not passed.
 */
export function lateFeeFor(input: {
  month: string;
  deadlineDay: number;
  fee: number;
  alreadyCharged: number;
  waived: boolean;
  paid: number;
  total: number;
  now?: Date;
}) {
  if (input.alreadyCharged > 0 || input.waived) return 0;
  if (input.fee <= 0) return 0;
  if (input.paid >= input.total) return 0;
  const now = input.now ?? new Date();
  if (now <= deadlineDate(input.month, input.deadlineDay)) return 0;
  return input.fee;
}
