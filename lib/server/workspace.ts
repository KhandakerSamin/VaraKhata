import { db } from "@/lib/db";
import {
  brokerStatusIn, expenseCatIn, genderIn, holdStatusIn, leadStageIn,
  listingStatusIn, listingTypeIn, makeJoinCodeFrom, mapAdminManager,
  mapAnnouncement, mapPublicBuilding, mapPublicFeed, mapRoommate, mapWaitlist,
  mapWorkspace, mapWorkspaceExtras, methodIn, normalizeCode, normalizePhone,
  payStatusIn, roomModeIn, sleepIn, tenantStatusIn, utilityIn,
} from "@/lib/api-shape";
import { meterShare } from "@/lib/calc";
import { dueReminderDaysLeft } from "@/lib/push";
import { notifyBuildingResidents, notifyManager, notifyResidents } from "./push";

/**
 * Live-mode data layer: every query is scoped to the signed-in manager's
 * Broker row, so one manager can never read or mutate another's buildings.
 * Client-generated ids are accepted as primary keys (optimistic UI keeps
 * the same ids after sync). Demo mode never reaches this file.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = Record<string, any>;

// New models aren't in the locally generated Prisma client (engine download
// is blocked in some sandboxes); Vercel regenerates it. Access via `d`.
const d = db as Any;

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
  const [listings, leads, waitlist, announcements, expenses, meterReadings,
    roommates, reports, holds, hiddenFeed] = await Promise.all([
    d.listing.findMany({ orderBy: { createdAt: "desc" } }),
    d.lead.findMany({
      where: { OR: [{ brokerId }, { brokerId: null }] },
      orderBy: { createdAt: "desc" },
    }),
    d.waitlistEntry.findMany({ orderBy: { createdAt: "desc" } }),
    d.announcement.findMany({ where: { brokerId }, orderBy: { createdAt: "desc" } }),
    d.expense.findMany({ where: { buildingId: { in: ids } }, orderBy: { date: "desc" } }),
    d.meterReading.findMany({ where: { buildingId: { in: ids } }, orderBy: { month: "desc" } }),
    d.roommateProfile.findMany({ orderBy: { createdAt: "desc" } }),
    d.listingReport.findMany({ orderBy: { createdAt: "desc" } }),
    d.bookingHold.findMany({
      where: { OR: [{ brokerId }, { brokerId: null }] },
      orderBy: { createdAt: "desc" },
    }),
    d.hiddenFeedItem.findMany({ where: { brokerId }, select: { feedItemId: true } }),
  ]);
  return {
    ...mapWorkspace({ broker, buildings, floors, rooms, seats, tenants, bills, payments, complaints, invites }),
    ...mapWorkspaceExtras({
      listings, leads, waitlist, announcements, expenses, meterReadings,
      roommates, reports, holds,
      hiddenFeedIds: hiddenFeed.map((h: Any) => h.feedItemId),
    }),
  };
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
  advanceMonths: p.advanceMonths ?? 1, utilityMode: utilityIn(p.utilityMode ?? "separate") as never,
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
      if (p.patch.utilityMode) patch.utilityMode = utilityIn(p.patch.utilityMode) as never;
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
      const existing = await db.bill.findMany({
        where: { id: { in: p.bills.map((b: Any) => b.id) } }, select: { id: true },
      });
      const existingIds = new Set(existing.map((b: Any) => b.id));
      const res = await db.bill.createMany({
        data: p.bills.map((b: Any) => ({
          id: b.id, tenantId: b.tenantId, seatId: b.seatId, buildingId: b.buildingId,
          month: b.month, rent: b.rent, utility: b.utility,
        })),
        skipDuplicates: true,
      });
      // Push "bill ready" to residents whose bill is actually new.
      const fresh = p.bills.filter((b: Any) => !existingIds.has(b.id));
      for (const b of fresh) {
        const building = await db.building.findUnique({ where: { id: b.buildingId } });
        if (building) await notifyResidents([b.tenantId], "bill-generated", {
          buildingName: building.name, code: building.joinCode, month: b.month,
          amount: b.rent + b.utility, deadlineDay: building.deadlineDay,
        });
      }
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
      const wasPending = payment.status === "PENDING";
      await db.payment.update({
        where: { id: p.paymentId }, data: { status: payStatusIn(p.status) },
      });
      if (wasPending && payStatusIn(p.status) === "APPROVED") {
        const building = await db.building.findUnique({
          where: { id: payment.bill.buildingId },
        });
        const approved = await db.payment.findMany({
          where: { billId: payment.billId, status: "APPROVED" },
        });
        const paid = approved.reduce((sum: number, x: Any) => sum + x.amount, 0);
        const total = payment.bill.rent + payment.bill.utility +
          (payment.bill.lateFeeWaived ? 0 : payment.bill.lateFee);
        if (building) await notifyResidents([payment.bill.tenantId], "payment-approved", {
          buildingName: building.name, code: building.joinCode,
          month: payment.bill.month, amount: payment.amount,
          due: Math.max(0, total - paid),
        });
      }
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

    case "complaint.create": {
      const seat = await db.seat.findFirst({ where: { tenantId: p.tenantId }, include: { room: true } });
      if (!seat || !(await scopedBuildingIds(brokerId)).includes(seat.room.buildingId))
        throw new ApiError(404, "Resident not found in your workspace.");
      await d.complaint.create({ data: { id: p.id, tenantId: p.tenantId, text: p.text, status: "OPEN" } });
      return { id: p.id };
    }
    case "rent.increase": {
      await ownBuilding(brokerId, p.buildingId);
      const rooms = await db.room.findMany({ where: { buildingId: p.buildingId } });
      const seats = await db.seat.findMany({ where: { roomId: { in: rooms.map((r: Any) => r.id) } } });
      await db.$transaction(async (tx: Any) => {
        for (const room of rooms) {
          const rent = p.mode === "percent"
            ? Math.round(room.rent * (1 + p.value / 100)) : room.rent + p.value;
          await tx.room.update({ where: { id: room.id }, data: { rent } });
        }
        for (const seat of seats) {
          if (seat.rentManual) continue;
          const count = seats.filter((x: Any) => x.roomId === seat.roomId).length || 1;
          const rent = p.mode === "percent"
            ? Math.round(seat.rent * (1 + p.value / 100))
            : seat.rent + Math.round(p.value / count);
          await tx.seat.update({ where: { id: seat.id }, data: { rent } });
        }
        if (p.note) await tx.building.update({
          where: { id: p.buildingId }, data: { rentIncreaseNote: p.note },
        });
      });
      return { rooms: rooms.length };
    }
    case "listing.submit": {
      await d.listing.create({ data: listingData(p, brokerId, "PENDING") });
      return { id: p.id };
    }
    case "listing.moderate": {
      const listing = await d.listing.findUnique({ where: { id: p.listingId } });
      if (!listing) throw new ApiError(404, "Listing not found.");
      await d.listing.update({
        where: { id: p.listingId },
        data: { status: listingStatusIn(p.status), brokerId: listing.brokerId ?? brokerId },
      });
      return { ok: true };
    }
    case "listing.verified": {
      const listing = await d.listing.findUnique({ where: { id: p.listingId } });
      if (!listing) throw new ApiError(404, "Listing not found.");
      await d.listing.update({
        where: { id: p.listingId },
        data: { verified: !!p.verified, brokerId: listing.brokerId ?? brokerId },
      });
      return { ok: true };
    }
    case "lead.create": {
      await d.lead.create({ data: leadData(p, brokerId) });
      return { id: p.id };
    }
    case "lead.stage": {
      const lead = await d.lead.findUnique({ where: { id: p.leadId } });
      if (!lead || (lead.brokerId && lead.brokerId !== brokerId))
        throw new ApiError(404, "Lead not found in your workspace.");
      await d.lead.update({
        where: { id: p.leadId },
        data: { stage: leadStageIn(p.stage), brokerId: lead.brokerId ?? brokerId },
      });
      return { ok: true };
    }
    case "lead.delete": {
      const lead = await d.lead.findUnique({ where: { id: p.leadId } });
      if (!lead || (lead.brokerId && lead.brokerId !== brokerId))
        throw new ApiError(404, "Lead not found in your workspace.");
      await d.lead.delete({ where: { id: p.leadId } });
      return { ok: true };
    }
    case "waitlist.add": {
      await d.waitlistEntry.create({ data: waitlistData(p) });
      return { id: p.id };
    }
    case "waitlist.delete": {
      await d.waitlistEntry.deleteMany({ where: { id: p.id } });
      return { ok: true };
    }
    case "announcement.create": {
      if (p.buildingId) await ownBuilding(brokerId, p.buildingId);
      await d.announcement.create({
        data: { id: p.id, brokerId, buildingId: p.buildingId ?? null, title: p.title, body: p.body },
      });
      const targets = p.buildingId
        ? [await db.building.findUnique({ where: { id: p.buildingId } })]
        : await db.building.findMany({ where: { brokerId } });
      let notified = 0;
      for (const building of targets.filter(Boolean)) {
        const r = await notifyBuildingResidents([building.id], "announcement", {
          buildingName: building.name, code: building.joinCode,
          title: p.title, body: p.body,
        });
        notified += r.sent;
      }
      return { id: p.id, notified };
    }
    case "reminder.send": {
      // Manager taps "send due reminder": push residents with due > 0
      // this month (one building, or all of the manager's buildings).
      if (p.buildingId) await ownBuilding(brokerId, p.buildingId);
      const buildings = p.buildingId
        ? [await db.building.findUnique({ where: { id: p.buildingId } })]
        : await db.building.findMany({ where: { brokerId } });
      const month = new Date().toISOString().slice(0, 7);
      let residents = 0;
      let notified = 0;
      for (const building of buildings.filter(Boolean)) {
        const due = await dueResidents(building.id, month);
        residents += due.length;
        for (const r of due) {
          const res = await notifyResidents([r.tenantId], "due-reminder", {
            buildingName: building.name, code: building.joinCode, month,
            due: r.due,
            daysLeft: Math.max(0, building.deadlineDay - new Date().getDate()),
          });
          notified += res.sent;
        }
      }
      return { residents, notified };
    }
    case "announcement.delete": {
      await d.announcement.deleteMany({ where: { id: p.id, brokerId } });
      return { ok: true };
    }
    case "expense.create": {
      await ownBuilding(brokerId, p.buildingId);
      await d.expense.create({
        data: {
          id: p.id, buildingId: p.buildingId, category: expenseCatIn(p.category),
          amount: p.amount, date: new Date(p.date), note: p.note ?? null,
        },
      });
      return { id: p.id };
    }
    case "expense.delete": {
      const expense = await d.expense.findUnique({ where: { id: p.id } });
      if (expense) { await ownBuilding(brokerId, expense.buildingId);
        await d.expense.delete({ where: { id: p.id } }); }
      return { ok: true };
    }
    case "meter.apply": {
      await ownBuilding(brokerId, p.buildingId);
      const readings: Any[] = p.readings ?? [];
      const bills = await db.bill.findMany({
        where: { buildingId: p.buildingId, month: p.month },
      });
      const seats = await db.seat.findMany({
        where: { id: { in: bills.map((b: Any) => b.seatId) } },
      });
      const seatRoom = new Map<string, string>(seats.map((s: Any) => [s.id, s.roomId]));
      let updated = 0;
      await db.$transaction(async (tx: Any) => {
        await tx.meterReading.deleteMany({
          where: { buildingId: p.buildingId, month: p.month },
        });
        for (const r of readings) {
          await tx.meterReading.create({
            data: {
              id: r.id, buildingId: p.buildingId, roomId: r.roomId, month: p.month,
              units: r.units, rate: r.rate, amount: r.amount,
              date: r.date ? new Date(r.date) : new Date(),
            },
          });
        }
        const byRoom = new Map<string, Any>(readings.map((r) => [r.roomId, r]));
        for (const bill of bills) {
          const roomId = seatRoom.get(bill.seatId);
          const reading = roomId && byRoom.get(roomId);
          if (!reading) continue;
          const roomBills = bills.filter((b: Any) => seatRoom.get(b.seatId) === roomId);
          await tx.bill.update({
            where: { id: bill.id },
            data: { utility: meterShare(reading.units, reading.rate, roomBills.length) },
          });
          updated++;
        }
        await tx.building.update({
          where: { id: p.buildingId },
          data: { utilityMode: "METER" as never, meterRate: p.rate },
        });
      });
      return { updated };
    }
    case "roommate.create": {
      await d.roommateProfile.create({ data: roommateData(p) });
      return { id: p.id };
    }
    case "report.create": {
      await createReport(p);
      return { ok: true };
    }
    case "report.resolve": {
      const report = await d.listingReport.findUnique({ where: { id: p.reportId } });
      if (!report) throw new ApiError(404, "Report not found.");
      await db.$transaction(async (tx: Any) => {
        await tx.listingReport.update({
          where: { id: p.reportId },
          data: { status: p.action === "hidden" ? "HIDDEN" : "DISMISSED" },
        });
        if (p.action === "hidden") {
          if (report.listingId) await tx.listing.updateMany({
            where: { id: report.listingId }, data: { status: "HIDDEN" },
          });
          await tx.hiddenFeedItem.upsert({
            where: { brokerId_feedItemId: { brokerId, feedItemId: report.feedItemId } },
            update: {}, create: { brokerId, feedItemId: report.feedItemId },
          });
        }
      });
      return { ok: true };
    }
    case "hold.create": {
      const res = await createHold(p, brokerId);
      if (!res.ok) throw new ApiError(409, "This seat/room is already held.");
      return res;
    }
    case "hold.status": {
      const hold = await d.bookingHold.findUnique({ where: { id: p.holdId } });
      if (!hold || (hold.brokerId && hold.brokerId !== brokerId))
        throw new ApiError(404, "Hold not found in your workspace.");
      await d.bookingHold.update({
        where: { id: p.holdId },
        data: { status: holdStatusIn(p.status), brokerId: hold.brokerId ?? brokerId },
      });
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
  return {
    ...mapPublicBuilding({ building, floors, rooms, seats, managerName: building.broker.name }),
    announcements: await buildingAnnouncements(building),
  };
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
  await notifyManager(building.brokerId, "join-request", {
    buildingName: building.name, code: building.joinCode,
    residentName: sub.name, room: seat.room?.number,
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
    announcements: await buildingAnnouncements(building),
  };
}

/* --------------------- shared create helpers (live) ----------------------- */

const listingData = (p: Any, brokerId: string | null, status: string) => ({
  id: p.id, brokerId, status, posterName: p.posterName, phone: p.phone,
  area: p.area, type: listingTypeIn(p.type ?? "seat"), gender: genderIn(p.gender ?? "any"),
  rent: Math.max(0, Math.round(p.rent ?? 0)), utility: Math.max(0, Math.round(p.utility ?? 0)),
  advanceMonths: p.advanceMonths ?? 1,
  availableDate: p.availableDate ? new Date(p.availableDate) : new Date(),
  details: p.details ?? null,
});
const leadData = (p: Any, brokerId: string | null) => ({
  id: p.id, brokerId, listingId: p.listingId ?? null, seatId: p.seatId ?? null,
  listingTitle: p.listingTitle ?? "", name: p.name, phone: p.phone, stage: "INTERESTED",
});
const waitlistData = (p: Any) => ({
  id: p.id, name: p.name, phone: p.phone, area: p.area,
  budget: Math.max(0, Math.round(p.budget ?? 0)),
  type: listingTypeIn(p.type ?? "seat"), gender: genderIn(p.gender ?? "any"),
});
const roommateData = (p: Any) => ({
  id: p.id, name: p.name, phone: p.phone, batch: p.batch ?? "",
  department: p.department ?? "", budget: Math.max(0, Math.round(p.budget ?? 0)),
  area: p.area, smoking: !!p.smoking, sleep: sleepIn(p.sleep ?? "flexible"),
  gender: genderIn(p.gender ?? "any"),
});

async function createReport(p: Any) {
  if (p.reporterPhone) {
    const dup = await d.listingReport.findFirst({
      where: { feedItemId: p.feedItemId, status: "OPEN", reporterPhone: p.reporterPhone },
    });
    if (dup) return dup;
  }
  return d.listingReport.create({
    data: {
      id: p.id, feedItemId: p.feedItemId, listingId: p.listingId ?? null,
      seatId: p.seatId ?? null, title: p.title ?? "", reason: p.reason ?? "",
      reporterName: p.reporterName ?? null, reporterPhone: p.reporterPhone ?? null,
      status: "OPEN",
    },
  });
}

/** Owner manager for a feed item: seat's building manager or listing's. */
async function feedOwnerBrokerId(p: Any): Promise<string | null> {
  if (p.seatId) {
    const seat = await db.seat.findUnique({ where: { id: p.seatId }, include: { room: true } });
    if (seat) {
      const building = await db.building.findUnique({ where: { id: seat.room.buildingId } });
      return building?.brokerId ?? null;
    }
  }
  if (p.listingId) {
    const listing = await d.listing.findUnique({ where: { id: p.listingId } });
    return listing?.brokerId ?? null;
  }
  return null;
}

async function createHold(p: Any, brokerId: string | null) {
  const active = await d.bookingHold.findFirst({
    where: { feedItemId: p.feedItemId, status: "ACTIVE", expiresAt: { gt: new Date() } },
  });
  if (active) return { ok: false as const };
  const owner = brokerId ?? (await feedOwnerBrokerId(p));
  const hold = await d.bookingHold.create({
    data: {
      id: p.id, brokerId: owner, feedItemId: p.feedItemId,
      listingId: p.listingId ?? null, seatId: p.seatId ?? null,
      title: p.title ?? "", name: p.name, phone: p.phone,
      tokenAmount: Math.max(0, Math.round(p.tokenAmount ?? 0)),
      status: "ACTIVE", expiresAt: new Date(Date.now() + 48 * 3600 * 1000),
    },
  });
  return { ok: true as const, id: hold.id, expiresAt: hold.expiresAt.toISOString() };
}

/* --------------------------- public feed ---------------------------------- */

export async function publicFeed() {
  const [buildings, rooms, listings, holds, roommates, waitlist] = await Promise.all([
    db.building.findMany(),
    db.room.findMany(),
    d.listing.findMany({ where: { status: "PUBLISHED" }, orderBy: { createdAt: "desc" } }),
    d.bookingHold.findMany({ where: { status: "ACTIVE", expiresAt: { gt: new Date() } } }),
    d.roommateProfile.findMany({ orderBy: { createdAt: "desc" } }),
    d.waitlistEntry.findMany({ orderBy: { createdAt: "desc" } }),
  ]);
  const seats = await db.seat.findMany({ where: { roomId: { in: rooms.map((r: Any) => r.id) } } });
  const tenantIds = seats.map((s: Any) => s.tenantId).filter(Boolean);
  const tenants = await db.tenant.findMany({
    where: { id: { in: tenantIds } }, select: { id: true, status: true },
  });
  return {
    items: mapPublicFeed({ buildings, rooms, seats, tenants, listings, holds }),
    roommates: roommates.map(mapRoommate),
    waitlist: waitlist.map(mapWaitlist),
  };
}

/** Public (no-login) writes from the To-Let feed / building pages. */
export async function publicAction(type: string, p: Any) {
  switch (type) {
    case "listing.submit":
      await d.listing.create({ data: listingData(p, null, "PENDING") });
      return { ok: true, id: p.id };
    case "lead.create": {
      const owner = await feedOwnerBrokerId(p);
      await d.lead.create({ data: leadData(p, owner) });
      return { ok: true, id: p.id };
    }
    case "waitlist.add":
      await d.waitlistEntry.create({ data: waitlistData(p) });
      return { ok: true, id: p.id };
    case "roommate.create":
      await d.roommateProfile.create({ data: roommateData(p) });
      return { ok: true, id: p.id };
    case "report.create":
      await createReport(p);
      return { ok: true };
    case "hold.create": {
      const res = await createHold(p, null);
      if (!res.ok) throw new ApiError(409, "This seat/room is already held.");
      return res;
    }
    default:
      throw new ApiError(400, `Unknown action: ${type}`);
  }
}

/** Resident lookup shared by bill view, TrxID submit and complaints. */
export async function residentByCodePhone(code: string, phoneRaw: string) {
  const building = await db.building.findUnique({
    where: { joinCode: normalizeCode(code) }, include: { broker: true },
  });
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
  const seat = tenant && seats.find((s: Any) => s.tenantId === tenant.id);
  const room = seat && rooms.find((r: Any) => r.id === seat.roomId);
  return { building, tenant, seat, room };
}

/**
 * Resident submits a bKash TrxID with building code + own phone (no login).
 * Creates a PENDING payment on the current month's bill; manager approves.
 */
export async function publicTrxSubmit(input: {
  code: string; phone: string; amount: number; trxId: string; method?: string;
}) {
  const found = await residentByCodePhone(input.code, input.phone);
  if (!found) return { result: "bad-code" as const };
  if (!found.tenant) return { result: "not-found" as const };
  const month = new Date().toISOString().slice(0, 7);
  const bill = await db.bill.findFirst({ where: { tenantId: found.tenant.id, month } });
  if (!bill) return { result: "no-bill" as const };
  const trxId = input.trxId.trim();
  const dup = await db.payment.findFirst({
    where: { billId: bill.id, trxId, status: { in: ["PENDING", "APPROVED"] } },
  });
  if (dup) return { result: "duplicate-trx" as const };
  const payment = await db.payment.create({
    data: {
      billId: bill.id, amount: Math.max(1, Math.round(input.amount)),
      method: methodIn(input.method ?? "bkash"), trxId, status: "PENDING",
    },
  });
  return { result: "ok" as const, paymentId: payment.id, month };
}

/** Resident raises a complaint with building code + own phone (no login). */
export async function publicComplaint(code: string, phone: string, text: string) {
  const found = await residentByCodePhone(code, phone);
  if (!found) return { result: "bad-code" as const };
  if (!found.tenant) return { result: "not-found" as const };
  await d.complaint.create({
    data: { tenantId: found.tenant.id, text: text.slice(0, 1000), status: "OPEN" },
  });
  return { result: "ok" as const };
}

/** Announcements visible to a building's residents (own + manager-wide). */
export async function buildingAnnouncements(building: Any) {
  const rows = await d.announcement.findMany({
    where: {
      brokerId: building.brokerId,
      OR: [{ buildingId: building.id }, { buildingId: null }],
    },
    orderBy: { createdAt: "desc" }, take: 10,
  });
  return rows.map(mapAnnouncement);
}

/* ------------------------------ Super Admin ------------------------------- */

export async function adminManagers() {
  const brokers = await db.broker.findMany({
    orderBy: { createdAt: "asc" }, include: { subscription: true },
  });
  const out = [];
  for (const broker of brokers) {
    const buildings = await db.building.findMany({
      where: { brokerId: broker.id }, select: { id: true },
    });
    const ids = buildings.map((b: Any) => b.id);
    const rooms = await db.room.findMany({
      where: { buildingId: { in: ids } }, select: { id: true },
    });
    const seats = await db.seat.findMany({
      where: { roomId: { in: rooms.map((r: Any) => r.id) }, tenantId: { not: null } },
      select: { tenantId: true },
    });
    const tenants = seats.length
      ? await db.tenant.count({
          where: { id: { in: seats.map((s: Any) => s.tenantId) }, status: { not: "LEFT" } },
        })
      : 0;
    out.push(mapAdminManager({
      broker, buildings: buildings.length, seats: seats.length, tenants,
      subscription: broker.subscription,
    }));
  }
  return out;
}

export async function adminSetManagerStatus(brokerId: string, status: string) {
  const broker = await db.broker.findUnique({ where: { id: brokerId } });
  if (!broker) throw new ApiError(404, "Manager not found.");
  const next = brokerStatusIn(status);
  if (!["TRIAL", "ACTIVE", "SUSPENDED"].includes(next))
    throw new ApiError(400, "Unknown status.");
  await db.$transaction(async (tx: Any) => {
    await tx.broker.update({ where: { id: brokerId }, data: { status: next } });
    if (next === "SUSPENDED" || next === "ACTIVE") {
      await tx.subscription.updateMany({
        where: { brokerId },
        data: { status: next === "SUSPENDED" ? "SUSPENDED" : "ACTIVE" },
      });
    }
  });
  return { ok: true, status: next.toLowerCase() };
}


/* --------------------------- push: due scan ------------------------------ */

/** Residents of a building with due > 0 for a month. */
async function dueResidents(buildingId: string, month: string) {
  const bills = await db.bill.findMany({
    where: { buildingId, month }, include: { payments: true },
  });
  return bills
    .map((bill: Any) => {
      const paid = bill.payments
        .filter((x: Any) => x.status === "APPROVED")
        .reduce((sum: number, x: Any) => sum + x.amount, 0);
      const total = bill.rent + bill.utility + (bill.lateFeeWaived ? 0 : bill.lateFee);
      return { tenantId: bill.tenantId as string, due: Math.max(0, total - paid) };
    })
    .filter((r: Any) => r.due > 0);
}

/**
 * Automatic due reminders (daily cron): buildings whose deadline is
 * 2 days / 1 day away, or today — push residents still due.
 */
export async function sendDueReminders(today = new Date()) {
  const month = today.toISOString().slice(0, 7);
  const buildings = await db.building.findMany();
  let checked = 0;
  let notified = 0;
  for (const building of buildings) {
    const daysLeft = dueReminderDaysLeft(building.deadlineDay, today);
    if (daysLeft == null) continue;
    checked++;
    for (const r of await dueResidents(building.id, month)) {
      const res = await notifyResidents([r.tenantId], "due-reminder", {
        buildingName: building.name, code: building.joinCode, month,
        due: r.due, daysLeft,
      });
      notified += res.sent;
    }
  }
  return { buildings: checked, notified };
}
