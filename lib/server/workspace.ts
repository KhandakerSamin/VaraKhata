import { db } from "@/lib/db";
import {
  makeJoinCodeFrom, mapPublicBuilding, mapWorkspace, methodIn, normalizeCode,
  normalizePhone, payStatusIn, roomModeIn, tenantStatusIn, utilityIn,
} from "@/lib/api-shape";

/**
 * Live-mode data layer: every query is scoped to the signed-in manager's
 * Broker row, so one manager can never read or mutate another's buildings.
 * Client-generated ids are accepted as primary keys (optimistic UI keeps
 * the same ids after sync). Demo mode never reaches this file.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = Record<string, any>;

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function managerFor(userId: string) {
  const broker = await db.broker.findUnique({ where: { userId } });
  if (!broker) throw new ApiError(403, "No manager profile for this account.");
  if (broker.status === "SUSPENDED") throw new ApiError(403, "This manager account is suspended.");
  return broker;
}

async function scopedBuildingIds(brokerId: string) {
  const rows = await db.building.findMany({ where: { brokerId }, select: { id: true } });
  return rows.map((r: Any) => r.id as string);
}

export async function loadWorkspace(brokerId: string) {
  const broker = await db.broker.findUniqueOrThrow({ where: { id: brokerId } });
  const buildings = await db.building.findMany({
    where: { brokerId }, orderBy: { createdAt: "asc" },
  });
  const ids = buildings.map((b: Any) => b.id);
  const [floors, rooms, bills] = await Promise.all([
    db.floor.findMany({ where: { buildingId: { in: ids } }, orderBy: { number: "asc" } }),
    db.room.findMany({ where: { buildingId: { in: ids } } }),
    db.bill.findMany({ where: { buildingId: { in: ids } }, orderBy: { month: "desc" } }),
  ]);
  const roomIds = rooms.map((r: Any) => r.id);
  const seats = await db.seat.findMany({ where: { roomId: { in: roomIds } } });
  const tenantIds = [...new Set([
    ...seats.map((s: Any) => s.tenantId).filter(Boolean),
    ...bills.map((b: Any) => b.tenantId),
  ])] as string[];
  const [tenants, payments, complaints, invites] = await Promise.all([
    db.tenant.findMany({ where: { id: { in: tenantIds } } }),
    db.payment.findMany({ where: { billId: { in: bills.map((b: Any) => b.id) } } }),
    db.complaint.findMany({ where: { tenantId: { in: tenantIds } }, orderBy: { createdAt: "desc" } }),
    db.invite.findMany({ where: { seatId: { in: seats.map((s: Any) => s.id) } }, orderBy: { createdAt: "desc" } }),
  ]);
  return mapWorkspace({ broker, buildings, floors, rooms, seats, tenants, bills, payments, complaints, invites });
}

async function ownBuilding(brokerId: string, buildingId: string) {
  const b = await db.building.findFirst({ where: { id: buildingId, brokerId } });
  if (!b) throw new ApiError(404, "Building not found in your workspace.");
  return b;
}
async function ownSeat(brokerId: string, seatId: string) {
  const seat = await db.seat.findUnique({ where: { id: seatId }, include: { room: true } });
  if (!seat || !(await scopedBuildingIds(brokerId)).includes(seat.room.buildingId))
    throw new ApiError(404, "Seat not found in your workspace.");
  return seat;
}

const buildingData = (p: Any) => ({
  name: p.name, area: p.area, address: p.address ?? null,
  advanceMonths: p.advanceMonths ?? 1, utilityMode: utilityIn(p.utilityMode ?? "separate"),
  utilityAmount: p.utilityAmount ?? 0, meterRate: p.meterRate ?? 12,
  deadlineDay: p.deadlineDay ?? 12, lateFee: p.lateFee ?? 0,
  bkashNumber: p.bkashNumber ?? null, gender: p.gender ?? null,
  listingsVerified: !!p.listingsVerified, rentIncreaseNote: p.rentIncreaseNote ?? null,
});

/** Dispatch one client mutation. Returns a small result object. */
export async function applyMutation(broker: Any, type: string, p: Any): Promise<Any> {
  const brokerId = broker.id as string;
  switch (type) {
    case "building.create": {
      let joinCode = p.joinCode ? normalizeCode(p.joinCode) : "";
      const taken = (await db.building.findMany({ select: { joinCode: true } }))
        .map((b: Any) => b.joinCode).filter(Boolean);
      if (!joinCode || taken.includes(joinCode))
        joinCode = makeJoinCodeFrom(broker.name, taken);
      const building = await db.building.create({
        data: { id: p.id, brokerId, ...buildingData(p), joinCode },
      });
      return { id: building.id, joinCode };
    }
    case "building.update": {
      await ownBuilding(brokerId, p.id);
      const patch: Any = {};
      for (const k of ["name","area","address","advanceMonths","utilityAmount","meterRate","deadlineDay","lateFee","bkashNumber","gender","listingsVerified","rentIncreaseNote"])
        if (k in p.patch) patch[k] = p.patch[k] ?? null;
      if (p.patch.utilityMode) patch.utilityMode = utilityIn(p.patch.utilityMode);
      if (p.patch.joinCode) {
        const code = normalizeCode(p.patch.joinCode);
        const clash = await db.building.findFirst({ where: { joinCode: code, NOT: { id: p.id } } });
        if (clash) throw new ApiError(409, `Code ${code} is already used by another building.`);
        patch.joinCode = code;
      }
      await db.building.update({ where: { id: p.id }, data: patch });
      return { ok: true };
    }
    case "rooms.bulk": {
      await ownBuilding(brokerId, p.buildingId);
      await db.$transaction(async (tx: Any) => {
        if (p.floor) await tx.floor.upsert({
          where: { id: p.floor.id }, update: {},
          create: { id: p.floor.id, buildingId: p.buildingId, number: p.floor.number },
        }).catch(async () => {
          // floor number may already exist under another id — reuse it
          const existing = await tx.floor.findFirst({
            where: { buildingId: p.buildingId, number: p.floor.number },
          });
          if (existing) for (const r of p.rooms) r.floorId = existing.id;
        });
        for (const r of p.rooms) {
          await tx.room.upsert({
            where: { id: r.id }, update: {},
            create: {
              id: r.id, buildingId: p.buildingId, floorId: r.floorId,
              flat: r.flat ?? null, number: r.number, mode: roomModeIn(r.mode), rent: r.rent,
            },
          });
        }
        for (const s of p.seats) {
          await tx.seat.upsert({
            where: { id: s.id }, update: {},
            create: { id: s.id, roomId: s.roomId, label: s.label, rent: s.rent },
          });
        }
      });
      return { rooms: p.rooms.length };
    }
    case "seat.rent": {
      await ownSeat(brokerId, p.seatId);
      await db.seat.update({ where: { id: p.seatId }, data: { rent: p.rent, rentManual: true } });
      return { ok: true };
    }
    case "resident.add": {
      const seat = await ownSeat(brokerId, p.seatId);
      if (seat.tenantId) throw new ApiError(409, "That seat is already occupied.");
      await db.$transaction(async (tx: Any) => {
        await tx.tenant.create({
          data: {
            id: p.id, name: p.name, phone: p.phone, fatherName: p.fatherName,
            fatherPhone: p.fatherPhone, bkash: p.bkash ?? null,
            facebook: p.facebook ?? null, nid: p.nid ?? null,
            moveIn: new Date(p.moveIn), advancePaid: p.advancePaid ?? 0, status: "ACTIVE",
          },
        });
        await tx.seat.update({ where: { id: p.seatId }, data: { tenantId: p.id } });
      });
      return { id: p.id };
    }
    case "resident.status": {
      const seat = await db.seat.findFirst({ where: { tenantId: p.tenantId }, include: { room: true } });
      const bill = await db.bill.findFirst({ where: { tenantId: p.tenantId } });
      const owned = seat
        ? (await scopedBuildingIds(brokerId)).includes(seat.room.buildingId)
        : bill && (await scopedBuildingIds(brokerId)).includes(bill.buildingId);
      if (!owned) throw new ApiError(404, "Resident not found in your workspace.");
      await db.$transaction(async (tx: Any) => {
        await tx.tenant.update({
          where: { id: p.tenantId },
          data: {
            status: tenantStatusIn(p.status),
            noticeAt: p.status === "notice" ? new Date() : undefined,
            leftAt: p.status === "left" ? new Date() : undefined,
          },
        });
        if (p.status === "left")
          await tx.seat.updateMany({ where: { tenantId: p.tenantId }, data: { tenantId: null } });
      });
      return { ok: true };
    }
    case "bills.generate": {
      for (const b of p.bills) await ownBuilding(brokerId, b.buildingId);
      const res = await db.bill.createMany({
        data: p.bills.map((b: Any) => ({
          id: b.id, tenantId: b.tenantId, seatId: b.seatId, buildingId: b.buildingId,
          month: b.month, rent: b.rent, utility: b.utility,
        })),
        skipDuplicates: true,
      });
      return { created: res.count };
    }
    case "bill.lateFees": {
      for (const u of p.updates) {
        const bill = await db.bill.findUnique({ where: { id: u.billId } });
        if (bill) { await ownBuilding(brokerId, bill.buildingId);
          await db.bill.update({ where: { id: u.billId }, data: { lateFee: u.lateFee } }); }
      }
      return { ok: true };
    }
    case "bill.waiveLateFee": {
      const bill = await db.bill.findUnique({ where: { id: p.billId } });
      if (!bill) throw new ApiError(404, "Bill not found.");
      await ownBuilding(brokerId, bill.buildingId);
      await db.bill.update({ where: { id: p.billId }, data: { lateFeeWaived: true } });
      return { ok: true };
    }
    case "payment.record": {
      const bill = await db.bill.findUnique({ where: { id: p.billId } });
      if (!bill) throw new ApiError(404, "Bill not found.");
      await ownBuilding(brokerId, bill.buildingId);
      await db.payment.create({
        data: {
          id: p.id, billId: p.billId, amount: p.amount, method: methodIn(p.method),
          trxId: p.trxId ?? null, status: payStatusIn(p.status ?? "approved"),
          date: p.date ? new Date(p.date) : new Date(),
        },
      });
      return { id: p.id };
    }
    case "payment.status": {
      const payment = await db.payment.findUnique({ where: { id: p.paymentId }, include: { bill: true } });
      if (!payment) throw new ApiError(404, "Payment not found.");
      await ownBuilding(brokerId, payment.bill.buildingId);
      await db.payment.update({
        where: { id: p.paymentId }, data: { status: payStatusIn(p.status) },
      });
      return { ok: true };
    }
    case "invite.create": {
      await ownSeat(brokerId, p.seatId);
      await db.invite.create({
        data: { id: p.id, code: p.code, seatId: p.seatId, status: "OPEN" },
      });
      return { id: p.id };
    }
    case "invite.approve": {
      const invite = await db.invite.findUnique({ where: { id: p.inviteId }, include: { seat: { include: { room: true } } } });
      if (!invite) throw new ApiError(404, "Join request not found.");
      await ownBuilding(brokerId, invite.seat.room.buildingId);
      if (invite.status !== "SUBMITTED" || !invite.name)
        throw new ApiError(409, "This join request is not waiting for approval.");
      if (invite.seat.tenantId) throw new ApiError(409, "That seat is already occupied.");
      const building = await db.building.findUniqueOrThrow({ where: { id: invite.seat.room.buildingId } });
      const tenantId = p.tenantId;
      const month = new Date().toISOString().slice(0, 7);
      await db.$transaction(async (tx: Any) => {
        await tx.tenant.create({
          data: {
            id: tenantId, name: invite.name, phone: invite.phone ?? "",
            fatherName: invite.fatherName ?? "", fatherPhone: invite.fatherPhone ?? "",
            bkash: invite.bkash, facebook: invite.facebook,
            moveIn: new Date(), advancePaid: invite.seat.rent * building.advanceMonths,
            status: "ACTIVE",
          },
        });
        await tx.seat.update({ where: { id: invite.seatId }, data: { tenantId } });
        await tx.bill.createMany({
          data: [{
            id: p.billId, tenantId, seatId: invite.seatId, buildingId: building.id,
            month, rent: invite.seat.rent,
            utility: building.utilityMode === "SEPARATE" ? building.utilityAmount : 0,
          }],
          skipDuplicates: true,
        });
        await tx.invite.update({ where: { id: invite.id }, data: { status: "USED" } });
      });
      return { tenantId };
    }
    case "invite.reject": {
      const invite = await db.invite.findUnique({ where: { id: p.inviteId }, include: { seat: { include: { room: true } } } });
      if (!invite) throw new ApiError(404, "Join request not found.");
      await ownBuilding(brokerId, invite.seat.room.buildingId);
      await db.invite.update({ where: { id: p.inviteId }, data: { status: "REJECTED" } });
      return { ok: true };
    }
    case "complaint.resolve": {
      const complaint = await db.complaint.findUnique({ where: { id: p.id } });
      if (!complaint) throw new ApiError(404, "Complaint not found.");
      const seat = await db.seat.findFirst({ where: { tenantId: complaint.tenantId }, include: { room: true } });
      if (!seat || !(await scopedBuildingIds(brokerId)).includes(seat.room.buildingId))
        throw new ApiError(404, "Complaint not found in your workspace.");
      await db.complaint.update({ where: { id: p.id }, data: { status: "RESOLVED" } });
      return { ok: true };
    }
    case "profile.update": {
      const patch: Any = {};
      for (const k of ["name", "phone", "bkashNumber", "bankDetails", "defaultDeadlineDay", "defaultLateFee"])
        if (k in p.patch) patch[k] = p.patch[k];
      await db.broker.update({ where: { id: brokerId }, data: patch });
      return { ok: true };
    }
    default:
      throw new ApiError(400, `Unknown mutation: ${type}`);
  }
}

/* ------------------------------- public ---------------------------------- */

export async function publicBuilding(code: string) {
  const building = await db.building.findUnique({
    where: { joinCode: normalizeCode(code) }, include: { broker: true },
  });
  if (!building) return null;
  const [floors, rooms] = await Promise.all([
    db.floor.findMany({ where: { buildingId: building.id }, orderBy: { number: "asc" } }),
    db.room.findMany({ where: { buildingId: building.id } }),
  ]);
  const seats = await db.seat.findMany({
    where: { roomId: { in: rooms.map((r: Any) => r.id) } },
  });
  return mapPublicBuilding({ building, floors, rooms, seats, managerName: building.broker.name });
}

export async function publicJoin(code: string, seatId: string, sub: Any) {
  const building = await db.building.findUnique({ where: { joinCode: normalizeCode(code) } });
  if (!building) return { result: "bad-code" as const };
  const seat = await db.seat.findUnique({ where: { id: seatId }, include: { room: true } });
  if (!seat || seat.room.buildingId !== building.id || seat.tenantId)
    return { result: "seat-taken" as const };
  const phone = normalizePhone(String(sub.phone ?? ""));
  const rooms = await db.room.findMany({ where: { buildingId: building.id }, select: { id: true } });
  const seats = await db.seat.findMany({
    where: { roomId: { in: rooms.map((r: Any) => r.id) }, tenantId: { not: null } },
    select: { tenantId: true },
  });
  const residents = await db.tenant.findMany({
    where: { id: { in: seats.map((s: Any) => s.tenantId) }, status: { not: "LEFT" } },
    select: { phone: true },
  });
  const pending = await db.invite.findMany({
    where: { seatId: { in: (await db.seat.findMany({ where: { roomId: { in: rooms.map((r: Any) => r.id) } }, select: { id: true } })).map((s: Any) => s.id) }, status: "SUBMITTED" },
    select: { phone: true },
  });
  if ([...residents, ...pending].some((r: Any) => normalizePhone(r.phone ?? "") === phone))
    return { result: "duplicate-phone" as const };
  await db.invite.create({
    data: {
      code: `join-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      seatId, viaBuildingCode: building.joinCode, status: "SUBMITTED",
      name: sub.name, phone: sub.phone, fatherName: sub.fatherName,
      fatherPhone: sub.fatherPhone, bkash: sub.bkash ?? null, facebook: sub.facebook ?? null,
    },
  });
  return { result: "ok" as const };
}

export async function publicBillLookup(code: string, phoneRaw: string) {
  const building = await db.building.findUnique({ where: { joinCode: normalizeCode(code) } });
  if (!building) return null;
  const phone = normalizePhone(phoneRaw);
  const rooms = await db.room.findMany({ where: { buildingId: building.id } });
  const seats = await db.seat.findMany({
    where: { roomId: { in: rooms.map((r: Any) => r.id) }, tenantId: { not: null } },
  });
  const tenants = await db.tenant.findMany({
    where: { id: { in: seats.map((s: Any) => s.tenantId) }, status: { not: "LEFT" } },
  });
  const tenant = tenants.find((t: Any) => normalizePhone(t.phone) === phone);
  if (!tenant) return { found: false as const };
  const seat = seats.find((s: Any) => s.tenantId === tenant.id);
  const room = rooms.find((r: Any) => r.id === seat?.roomId);
  const month = new Date().toISOString().slice(0, 7);
  const bill = await db.bill.findFirst({
    where: { tenantId: tenant.id, month }, include: { payments: true },
  });
  const paid = bill?.payments
    .filter((p: Any) => p.status === "APPROVED")
    .reduce((s: number, p: Any) => s + p.amount, 0) ?? 0;
  const total = bill ? bill.rent + bill.utility + (bill.lateFeeWaived ? 0 : bill.lateFee) : 0;
  return {
    found: true as const,
    resident: { name: tenant.name, status: tenant.status.toLowerCase() },
    building: { name: building.name, area: building.area, deadlineDay: building.deadlineDay, bkashNumber: building.bkashNumber },
    seat: seat && room ? { room: room.number, label: seat.label, rent: seat.rent } : null,
    bill: bill ? { month, rent: bill.rent, utility: bill.utility, lateFee: bill.lateFeeWaived ? 0 : bill.lateFee, total, paid, due: Math.max(0, total - paid) } : null,
  };
}
