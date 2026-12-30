import { db, dbEnabled } from "@/lib/db";

// Local unions mirroring prisma/schema.prisma enums (keeps types working
// even before `prisma generate` has run).
export type RoomMode = "WHOLE" | "SEAT";
export type UtilityMode = "INCLUDED" | "SEPARATE" | "METER";

/**
 * Server data layer (activation phase).
 * Implemented against the Prisma schema but NOT yet wired into UI pages —
 * the UI keeps running on the local demo store until DATABASE_URL is set
 * and pages are switched over one by one. Every function no-ops safely
 * (returns null / empty) in demo mode.
 */

function requireDb() {
  if (!dbEnabled) return false;
  return true;
}

/** Full broker workspace: profile, subscription, buildings with floors/rooms/seats/tenants. */
export async function getBrokerWorkspace(userId: string) {
  if (!requireDb()) return null;
  return db.broker.findUnique({
    where: { userId },
    include: {
      subscription: true,
      buildings: {
        orderBy: { createdAt: "asc" },
        include: {
          floors: { orderBy: { number: "asc" } },
          rooms: {
            orderBy: { number: "asc" },
            include: {
              floor: true,
              seats: { include: { tenant: true }, orderBy: { label: "asc" } },
            },
          },
        },
      },
    },
  });
}

export interface CreateBuildingInput {
  name: string;
  area: string;
  address?: string;
  advanceMonths?: number; // 0, 1 or 2
  utilityMode?: UtilityMode;
  utilityAmount?: number;
  meterRate?: number;
  deadlineDay?: number;
  lateFee?: number;
  bkashNumber?: string;
  /** e.g. [{ floor: 1, rooms: ["101","102"] }] — bulk room creation by range happens in the UI. */
  floors?: { number: number; rooms: { number: string; flat?: string; mode: RoomMode; rent: number; seats: number }[] }[];
}

const seatLabels = ["A", "B", "C", "D", "E", "F", "G", "H"];

export async function createBuilding(userId: string, input: CreateBuildingInput) {
  if (!requireDb()) return null;
  const broker = await db.broker.findUnique({ where: { userId }, select: { id: true } });
  if (!broker) throw new Error("Broker profile not found for this user.");

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return db.$transaction(async (tx: any) => {
    const building = await tx.building.create({
      data: {
        brokerId: broker.id,
        name: input.name,
        area: input.area,
        address: input.address ?? null,
        advanceMonths: input.advanceMonths ?? 1,
        utilityMode: input.utilityMode ?? "SEPARATE",
        utilityAmount: input.utilityAmount ?? 0,
        meterRate: input.meterRate ?? 12,
        deadlineDay: input.deadlineDay ?? 12,
        lateFee: input.lateFee ?? 0,
        bkashNumber: input.bkashNumber ?? null,
      },
    });

    for (const f of input.floors ?? []) {
      const floor = await tx.floor.create({
        data: { buildingId: building.id, number: f.number },
      });
      for (const r of f.rooms) {
        const seatCount = r.mode === "WHOLE" ? 1 : Math.max(1, r.seats);
        const seatRent = Math.round(r.rent / seatCount);
        await tx.room.create({
          data: {
            buildingId: building.id,
            floorId: floor.id,
            flat: r.flat ?? null,
            number: r.number,
            mode: r.mode,
            rent: r.rent,
            seats: {
              create: Array.from({ length: seatCount }, (_, i) => ({
                label: r.mode === "WHOLE" ? "Whole room" : seatLabels[i] ?? String(i + 1),
                rent: r.mode === "WHOLE" ? r.rent : seatRent,
              })),
            },
          },
        });
      }
    }
    return building;
  });
}

/**
 * Generate one month's bills (YYYY-MM) for every occupied seat of a broker.
 * Idempotent: Bill is unique per tenant+month, existing bills are skipped.
 * Returns how many bills were created.
 */
export async function generateBills(userId: string, month: string) {
  if (!requireDb()) return 0;
  if (!/^\d{4}-\d{2}$/.test(month)) throw new Error("month must be YYYY-MM");

  const broker = await db.broker.findUnique({
    where: { userId },
    include: {
      buildings: {
        include: {
          rooms: {
            include: { seats: { where: { tenantId: { not: null } }, include: { tenant: true } } },
          },
        },
      },
    },
  });
  if (!broker) throw new Error("Broker profile not found for this user.");

  let created = 0;
  for (const building of broker.buildings) {
    for (const room of building.rooms) {
      for (const seat of room.seats) {
        if (!seat.tenantId || seat.tenant?.status === "LEFT") continue;
        const utility =
          building.utilityMode === "SEPARATE" ? building.utilityAmount : 0;
        const res = await db.bill.createMany({
          data: [
            {
              tenantId: seat.tenantId,
              seatId: seat.id,
              buildingId: building.id,
              month,
              rent: seat.rent,
              utility,
            },
          ],
          skipDuplicates: true,
        });
        created += res.count;
      }
    }
  }
  return created;
}
