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
