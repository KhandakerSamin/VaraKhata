import { describe, expect, it } from "vitest";
import {
  billStatusCalc,
  billTotalParts,
  lateFeeFor,
  meterShare,
  seatRentFromRoom,
  taka,
  waNumber,
} from "./calc";

describe("seat rent division", () => {
  it("divides room rent across seats", () => {
    expect(seatRentFromRoom(5500, 2)).toBe(2750);
    expect(seatRentFromRoom(6000, 3)).toBe(2000);
  });
  it("rounds to whole taka and never divides by zero", () => {
    expect(seatRentFromRoom(5000, 3)).toBe(1667);
    expect(seatRentFromRoom(5000, 0)).toBe(5000);
  });
});

describe("bill total", () => {
  it("adds rent, utility and late fee", () => {
    expect(
      billTotalParts({ rent: 2750, utility: 250, lateFee: 100, lateFeeWaived: false }),
    ).toBe(3100);
  });
  it("drops a waived late fee", () => {
    expect(
      billTotalParts({ rent: 2750, utility: 250, lateFee: 100, lateFeeWaived: true }),
    ).toBe(3000);
  });
});

describe("bill status", () => {
  const base = { total: 3000, month: "2027-01", deadlineDay: 12 };
  it("paid when fully covered, even past deadline", () => {
    expect(
      billStatusCalc({ ...base, paid: 3000, hasPending: false, now: new Date(2027, 0, 20) }),
    ).toBe("paid");
  });
  it("pending while a TrxID waits for approval", () => {
    expect(
      billStatusCalc({ ...base, paid: 0, hasPending: true, now: new Date(2027, 0, 5) }),
    ).toBe("pending");
  });
  it("partial when some rent arrived", () => {
    expect(
      billStatusCalc({ ...base, paid: 1500, hasPending: false, now: new Date(2027, 0, 20) }),
    ).toBe("partial");
  });
  it("due before deadline, overdue after", () => {
    expect(
      billStatusCalc({ ...base, paid: 0, hasPending: false, now: new Date(2027, 0, 10) }),
    ).toBe("due");
    expect(
      billStatusCalc({ ...base, paid: 0, hasPending: false, now: new Date(2027, 0, 13) }),
    ).toBe("overdue");
  });
});

describe("late fee", () => {
  const base = {
    month: "2027-01",
    deadlineDay: 12,
    fee: 100,
    alreadyCharged: 0,
    waived: false,
    paid: 0,
    total: 3000,
  };
  it("applies after the deadline on an unpaid bill", () => {
    expect(lateFeeFor({ ...base, now: new Date(2027, 0, 13) })).toBe(100);
  });
  it("does not apply before the deadline", () => {
    expect(lateFeeFor({ ...base, now: new Date(2027, 0, 12, 12) })).toBe(0);
  });
  it("never double-charges, respects waiver, disabled fee and paid bills", () => {
    const after = new Date(2027, 0, 20);
    expect(lateFeeFor({ ...base, alreadyCharged: 100, now: after })).toBe(0);
    expect(lateFeeFor({ ...base, waived: true, now: after })).toBe(0);
    expect(lateFeeFor({ ...base, fee: 0, now: after })).toBe(0);
    expect(lateFeeFor({ ...base, paid: 3000, now: after })).toBe(0);
  });
});

describe("meter split", () => {
  it("splits a room meter amount across billed seats", () => {
    expect(meterShare(50, 12, 2)).toBe(300); // 600 taka room, 2 seats
    expect(meterShare(41, 12, 3)).toBe(164);
    expect(meterShare(0, 12, 2)).toBe(0);
  });
});

describe("taka formatting", () => {
  it("uses lakh grouping", () => {
    expect(taka(2750)).toBe("৳2,750");
    expect(taka(255000)).toBe("৳2,55,000");
    expect(taka(500)).toBe("৳500");
  });
});

describe("WhatsApp number normalisation", () => {
  it("converts local BD numbers to international", () => {
    expect(waNumber("01712345678")).toBe("8801712345678");
    expect(waNumber("01712-345 678")).toBe("8801712345678");
  });
  it("keeps already-international numbers", () => {
    expect(waNumber("+880 1712 345678")).toBe("8801712345678");
    expect(waNumber("8801712345678")).toBe("8801712345678");
  });
});
