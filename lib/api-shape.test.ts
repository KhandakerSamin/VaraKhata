import { describe, expect, it } from "vitest";
import {
  makeJoinCodeFrom, mapPublicBuilding, mapWorkspace, normalizePhone, rateLimit,
} from "./api-shape";

const broker = { name: "Faisal Rahman", phone: "01712345678", bkashNumber: "01712345678" };
const building = {
  id: "b1", name: "Haji Villa", area: "Dattapara", advanceMonths: 1,
  utilityMode: "SEPARATE", utilityAmount: 250, meterRate: 12, deadlineDay: 12,
  lateFee: 100, bkashNumber: "01712345678", joinCode: "FAISAL01", gender: "male",
};

describe("workspace mapping", () => {
  const ws = mapWorkspace({
    broker, buildings: [building],
    floors: [{ id: "f1", buildingId: "b1", number: 1 }],
    rooms: [{ id: "r1", buildingId: "b1", floorId: "f1", flat: null, number: "101", mode: "SEAT", rent: 5500 }],
    seats: [
      { id: "s1", roomId: "r1", label: "A", rent: 2750, tenantId: "t1" },
      { id: "s2", roomId: "r1", label: "B", rent: 2750, tenantId: null },
    ],
    tenants: [{
      id: "t1", name: "Rakib Hasan", phone: "01711111111", fatherName: "Abdul Hasan",
      fatherPhone: "01811111111", bkash: null, facebook: null, nid: null,
      moveIn: new Date("2026-09-01T00:00:00Z"), advancePaid: 2750, status: "ACTIVE",
    }],
    bills: [{ id: "bill1", tenantId: "t1", seatId: "s1", buildingId: "b1", month: "2026-12", rent: 2750, utility: 250, lateFee: 0, lateFeeWaived: false }],
    payments: [
      { id: "p1", billId: "bill1", amount: 3000, method: "BKASH", trxId: "9HX1", status: "PENDING", date: new Date("2026-12-05T00:00:00Z") },
      { id: "p2", billId: "bill1", amount: 100, method: "CASH", trxId: null, status: "REJECTED", date: new Date("2026-12-05T00:00:00Z") },
    ],
    complaints: [{ id: "c1", tenantId: "t1", text: "Water low", status: "OPEN", createdAt: new Date("2026-12-08T00:00:00Z") }],
    invites: [{ id: "i1", code: "abc", seatId: "s2", viaBuildingCode: "FAISAL01", status: "SUBMITTED", createdAt: new Date("2026-12-09T00:00:00Z"), name: "Sakib", phone: "01722222222", fatherName: "F", fatherPhone: "01822222222" }],
  });

  it("maps enums, dates and seat link into client shape", () => {
    expect(ws.buildings[0]).toMatchObject({ utilityMode: "separate", joinCode: "FAISAL01" });
    expect(ws.rooms[0].mode).toBe("seat");
    expect(ws.tenants[0]).toMatchObject({ seatId: "s1", status: "active", moveIn: "2026-09-01" });
    expect(ws.seats[1].tenantId).toBeUndefined();
    expect(ws.complaints[0]).toMatchObject({ status: "open", date: "2026-12-08" });
    expect(ws.invites[0].submission?.name).toBe("Sakib");
    expect(ws.profile.defaultDeadlineDay).toBe(12);
  });

  it("drops rejected payments, keeps pending TrxID", () => {
    expect(ws.payments).toHaveLength(1);
    expect(ws.payments[0]).toMatchObject({ method: "bkash", status: "pending", date: "2026-12-05" });
  });
});

describe("public building mapping", () => {
  it("hides resident identity, only occupied flag", () => {
    const pub = mapPublicBuilding({
      building, managerName: "Faisal Rahman",
      floors: [{ id: "f1", buildingId: "b1", number: 1 }],
      rooms: [{ id: "r1", buildingId: "b1", floorId: "f1", number: "101", mode: "SEAT", rent: 5500 }],
      seats: [{ id: "s1", roomId: "r1", label: "A", rent: 2750, tenantId: "t1" }],
    });
    expect(pub.seats[0].occupied).toBe(true);
    expect(JSON.stringify(pub)).not.toContain("t1");
  });
});

describe("join codes and phone", () => {
  it("generates next free FAISAL serial", () => {
    expect(makeJoinCodeFrom("Faisal Rahman", [])).toBe("FAISAL01");
    expect(makeJoinCodeFrom("Md. Faisal Rahman", ["FAISAL01"])).toBe("FAISAL02");
  });
  it("normalises +880 phones", () => {
    expect(normalizePhone("+880 1712-345678")).toBe("01712345678");
  });
});

describe("rate limit", () => {
  it("allows up to limit then blocks until window resets", () => {
    const hits = new Map();
    expect(rateLimit(hits, "ip", 2, 1000, 0)).toBe(true);
    expect(rateLimit(hits, "ip", 2, 1000, 100)).toBe(true);
    expect(rateLimit(hits, "ip", 2, 1000, 200)).toBe(false);
    expect(rateLimit(hits, "ip", 2, 1000, 1500)).toBe(true);
  });
});

import {
  holdStatusOut, mapAdminManager, mapPublicFeed, mapWorkspaceExtras,
} from "./api-shape";

describe("feed/operations mapping", () => {
  it("maps listings, leads, expenses, holds into client shape", () => {
    const x = mapWorkspaceExtras({
      listings: [{ id: "l1", status: "PENDING", verified: false, posterName: "Fatema", phone: "017", area: "Charabag", type: "SEAT", gender: "FEMALE", rent: 3000, utility: 0, advanceMonths: 1, availableDate: new Date("2026-12-01T00:00:00Z"), details: null, createdAt: new Date("2026-12-02T00:00:00Z") }],
      leads: [{ id: "ld1", listingTitle: "Seat", seatId: null, name: "Rifat", phone: "018", stage: "VISITED", createdAt: new Date("2026-12-03T00:00:00Z") }],
      expenses: [{ id: "e1", buildingId: "b1", category: "CLEANING", amount: 4500, date: new Date("2026-12-02T00:00:00Z"), note: null }],
      meterReadings: [{ id: "m1", buildingId: "b1", roomId: "r1", month: "2026-12", units: 120.5, rate: 12, amount: 1446, date: new Date("2026-12-28T00:00:00Z") }],
      holds: [{ id: "h1", feedItemId: "seat-s2", listingId: null, seatId: "s2", title: "Seat", name: "Naim", phone: "019", tokenAmount: 1000, status: "ACTIVE", createdAt: new Date(), expiresAt: new Date(Date.now() - 1000) }],
      hiddenFeedIds: ["listing-x"],
    });
    expect(x.listings[0]).toMatchObject({ status: "pending", type: "seat", gender: "female", availableDate: "2026-12-01" });
    expect(x.leads[0]).toMatchObject({ stage: "visited", date: "2026-12-03" });
    expect(x.expenses[0].category).toBe("cleaning");
    expect(x.meterReadings[0].units).toBe(120.5);
    expect(x.holds[0].status).toBe("expired"); // past expiry reads expired
    expect(x.hiddenFeedIds).toEqual(["listing-x"]);
    expect(holdStatusOut("ACTIVE", new Date(Date.now() + 3600_000))).toBe("active");
  });

  it("public feed: vacant + freeing seats and published listings only, held flag, no identities", () => {
    const items = mapPublicFeed({
      buildings: [building],
      rooms: [{ id: "r1", buildingId: "b1", floorId: "f1", flat: null, number: "101", mode: "SEAT", rent: 5500 }],
      seats: [
        { id: "s1", roomId: "r1", label: "A", rent: 2750, tenantId: "t1" },
        { id: "s2", roomId: "r1", label: "B", rent: 2750, tenantId: null },
        { id: "s3", roomId: "r1", label: "C", rent: 2750, tenantId: "t2" },
      ],
      tenants: [{ id: "t1", status: "ACTIVE" }, { id: "t2", status: "NOTICE" }],
      listings: [
        { id: "l1", status: "PUBLISHED", verified: true, posterName: "Fatema", phone: "017", area: "Charabag", type: "SEAT", gender: "FEMALE", rent: 3000, utility: 0, advanceMonths: 1, availableDate: new Date("2020-01-01"), details: null },
        { id: "l2", status: "PENDING", verified: false, posterName: "X", phone: "018", area: "Changao", type: "ROOM", gender: "MALE", rent: 6000, utility: 0, advanceMonths: 1, availableDate: new Date(), details: null },
      ],
      holds: [{ feedItemId: "seat-s2", status: "ACTIVE", expiresAt: new Date(Date.now() + 3600_000) }],
      now: new Date("2026-12-31T00:00:00Z"),
    });
    const ids = items.map((i) => i.id);
    expect(ids).toContain("seat-s2");
    expect(ids).toContain("seat-s3"); // freeing (notice)
    expect(ids).not.toContain("seat-s1"); // occupied
    expect(ids).toContain("listing-l1");
    expect(ids).not.toContain("listing-l2"); // pending moderation
    expect(items.find((i) => i.id === "seat-s2")?.held).toBe(true);
    expect(items.find((i) => i.id === "seat-s3")?.availableNow).toBe(false);
    expect(JSON.stringify(items)).not.toContain("t1");
  });

  it("admin manager row carries counts, status and per-seat bill", () => {
    const row = mapAdminManager({
      broker: { id: "br1", name: "Faisal Rahman", area: "Dattapara", phone: "017", status: "TRIAL", createdAt: new Date("2026-12-01T00:00:00Z") },
      buildings: 2, seats: 100, tenants: 92,
      subscription: { status: "TRIAL", pricePerSeat: 5, trialEndsAt: new Date("2027-02-01T00:00:00Z") },
    });
    expect(row).toMatchObject({ status: "trial", buildings: 2, tenants: 92, joined: "2026-12-01" });
    expect(row.subscription?.monthlyBill).toBe(500);
  });
});
