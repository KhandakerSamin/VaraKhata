/**
 * Pure mapping between database rows (Prisma, UPPERCASE enums, Date objects)
 * and the client store shape (lib/store.tsx, lowercase enums, ISO strings).
 * No Prisma import here so it unit-tests without a database.
 */

export type DbDate = Date | string | null | undefined;

export const isoDate = (d: DbDate): string =>
  !d ? "" : typeof d === "string" ? d.slice(0, 10) : d.toISOString().slice(0, 10);

export const normalizePhone = (p: string) => p.replace(/\D/g, "").replace(/^880/, "0");
export const normalizeCode = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, "");

export const roomModeOut = (m: string) => (m === "WHOLE" ? "whole" : "seat") as "whole" | "seat";
export const roomModeIn = (m: string) => (m === "whole" ? "WHOLE" : "SEAT");
export const utilityOut = (m: string) =>
  (m === "INCLUDED" ? "included" : m === "METER" ? "meter" : "separate") as
    | "included" | "separate" | "meter";
export const utilityIn = (m: string) =>
  m === "included" ? "INCLUDED" : m === "meter" ? "METER" : "SEPARATE";
export const tenantStatusOut = (s: string) =>
  (s === "NOTICE" ? "notice" : s === "LEFT" ? "left" : "active") as "active" | "notice" | "left";
export const tenantStatusIn = (s: string) =>
  s === "notice" ? "NOTICE" : s === "left" ? "LEFT" : "ACTIVE";
export const methodOut = (m: string) =>
  (m === "CASH" ? "cash" : m === "BANK" ? "bank" : "bkash") as "bkash" | "cash" | "bank";
export const methodIn = (m: string) => (m === "cash" ? "CASH" : m === "bank" ? "BANK" : "BKASH");
export const payStatusOut = (s: string) => (s === "PENDING" ? "pending" : "approved") as "approved" | "pending";
export const payStatusIn = (s: string) =>
  s === "pending" ? "PENDING" : s === "rejected" ? "REJECTED" : "APPROVED";
export const inviteStatusOut = (s: string) =>
  (s === "SUBMITTED" ? "submitted" : s === "USED" ? "used" : s === "REJECTED" || s === "EXPIRED" ? "rejected" : "open") as
    | "open" | "submitted" | "used" | "rejected";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;

export const mapBuilding = (b: Row) => ({
  id: b.id, name: b.name, area: b.area, address: b.address ?? undefined,
  advanceMonths: b.advanceMonths, utilityMode: utilityOut(b.utilityMode),
  utilityAmount: b.utilityAmount, meterRate: b.meterRate ?? undefined,
  listingsVerified: b.listingsVerified ?? undefined,
  deadlineDay: b.deadlineDay, lateFee: b.lateFee,
  bkashNumber: b.bkashNumber ?? undefined,
  gender: (b.gender ?? undefined) as "male" | "female" | "any" | undefined,
  rentIncreaseNote: b.rentIncreaseNote ?? undefined,
  joinCode: b.joinCode ?? undefined,
});

export const mapFloor = (f: Row) => ({ id: f.id, buildingId: f.buildingId, number: f.number });

export const mapRoom = (r: Row) => ({
  id: r.id, buildingId: r.buildingId, floorId: r.floorId,
  flat: r.flat ?? undefined, number: r.number,
  mode: roomModeOut(r.mode), rent: r.rent,
});

export const mapSeat = (s: Row) => ({
  id: s.id, roomId: s.roomId, label: s.label, rent: s.rent,
  tenantId: s.tenantId ?? undefined,
  rentManual: s.rentManual || undefined,
});

export const mapTenant = (t: Row, seatId: string) => ({
  id: t.id, name: t.name, phone: t.phone, fatherName: t.fatherName,
  fatherPhone: t.fatherPhone, bkash: t.bkash ?? undefined,
  facebook: t.facebook ?? undefined, nid: t.nid ?? undefined,
  seatId, moveIn: isoDate(t.moveIn), advancePaid: t.advancePaid,
  status: tenantStatusOut(t.status),
});

export const mapBill = (b: Row) => ({
  id: b.id, tenantId: b.tenantId, seatId: b.seatId, buildingId: b.buildingId,
  month: b.month, rent: b.rent, utility: b.utility,
  lateFee: b.lateFee, lateFeeWaived: b.lateFeeWaived,
});

export const mapPayment = (p: Row) => ({
  id: p.id, billId: p.billId, amount: p.amount, method: methodOut(p.method),
  trxId: p.trxId ?? undefined, status: payStatusOut(p.status), date: isoDate(p.date),
});

export const mapComplaint = (c: Row) => ({
  id: c.id, tenantId: c.tenantId, text: c.text,
  status: (c.status === "RESOLVED" ? "resolved" : "open") as "open" | "resolved",
  date: isoDate(c.createdAt),
});

export const mapInvite = (i: Row) => ({
  id: i.id, code: i.code, seatId: i.seatId,
  viaBuildingCode: i.viaBuildingCode ?? undefined,
  status: inviteStatusOut(i.status), createdAt: isoDate(i.createdAt),
  submission: i.name
    ? {
        name: i.name, phone: i.phone ?? "", fatherName: i.fatherName ?? "",
        fatherPhone: i.fatherPhone ?? "", bkash: i.bkash ?? undefined,
        facebook: i.facebook ?? undefined,
      }
    : undefined,
});

export const mapProfile = (broker: Row) => ({
  name: broker.name, phone: broker.phone,
  bkashNumber: broker.bkashNumber ?? broker.phone ?? "",
  bankDetails: broker.bankDetails ?? "",
  defaultDeadlineDay: broker.defaultDeadlineDay ?? 12,
  defaultLateFee: broker.defaultLateFee ?? 0,
});

/** Assemble the client-store core from flat DB rows. */
export function mapWorkspace(input: {
  broker: Row; buildings: Row[]; floors: Row[]; rooms: Row[]; seats: Row[];
  tenants: Row[]; bills: Row[]; payments: Row[]; complaints: Row[]; invites: Row[];
}) {
  const seatByTenant = new Map<string, string>();
  for (const s of input.seats) if (s.tenantId) seatByTenant.set(s.tenantId, s.id);
  return {
    profile: mapProfile(input.broker),
    buildings: input.buildings.map(mapBuilding),
    floors: input.floors.map(mapFloor),
    rooms: input.rooms.map(mapRoom),
    seats: input.seats.map(mapSeat),
    // Residents who left keep their history; seatId may be empty then.
    tenants: input.tenants.map((t) => mapTenant(t, seatByTenant.get(t.id) ?? "")),
    bills: input.bills.map(mapBill),
    payments: input.payments.filter((p) => p.status !== "REJECTED").map(mapPayment),
    complaints: input.complaints.map(mapComplaint),
    invites: input.invites.map(mapInvite),
  };
}

/** Public building view: no resident identities, only occupied flags. */
export function mapPublicBuilding(input: {
  building: Row; floors: Row[]; rooms: Row[]; seats: Row[]; managerName: string;
}) {
  return {
    building: mapBuilding(input.building),
    managerName: input.managerName,
    floors: input.floors.map(mapFloor),
    rooms: input.rooms.map(mapRoom),
    seats: input.seats.map((s) => ({
      id: s.id, roomId: s.roomId, label: s.label, rent: s.rent,
      occupied: !!s.tenantId, tenantId: s.tenantId ? "occupied" : undefined,
      rentManual: undefined,
    })),
  };
}

/** FAISAL01-style join code from manager name + first free serial. */
export function makeJoinCodeFrom(managerName: string, taken: Iterable<string>): string {
  const base =
    managerName.replace(/^(md\.?|mohammad|muhammad)\s+/i, "").split(/\s+/)[0]
      ?.replace(/[^A-Za-z]/g, "").toUpperCase() || "HOME";
  const set = new Set([...taken].map(normalizeCode));
  for (let n = 1; n < 1000; n++) {
    const code = `${base}${String(n).padStart(2, "0")}`;
    if (!set.has(code)) return code;
  }
  return `${base}${Date.now() % 10000}`;
}

/** Basic fixed-window rate limiter (per key), pure for tests. */
export function rateLimit(
  hits: Map<string, { count: number; resetAt: number }>,
  key: string, limit: number, windowMs: number, now = Date.now(),
): boolean {
  const cur = hits.get(key);
  if (!cur || cur.resetAt <= now) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (cur.count >= limit) return false;
  cur.count++;
  return true;
}

/* ---------------- feed / operations mapping (live coverage) --------------- */

export const listingStatusOut = (s: string) =>
  s.toLowerCase() as "published" | "pending" | "rejected" | "hidden";
export const listingStatusIn = (s: string) => s.toUpperCase();
export const listingTypeOut = (s: string) => (s === "ROOM" ? "room" : "seat") as "seat" | "room";
export const listingTypeIn = (s: string) => (s === "room" ? "ROOM" : "SEAT");
export const genderOut = (s: string) =>
  (s === "MALE" ? "male" : s === "FEMALE" ? "female" : "any") as "male" | "female" | "any";
export const genderIn = (s: string) => (s === "male" ? "MALE" : s === "female" ? "FEMALE" : "ANY");
export const leadStageOut = (s: string) => s.toLowerCase() as "interested" | "visited" | "booked";
export const leadStageIn = (s: string) => s.toUpperCase();
export const expenseCatOut = (s: string) => s.toLowerCase() as
  "repair" | "cleaning" | "electricity" | "water" | "other";
export const expenseCatIn = (s: string) => s.toUpperCase();
export const sleepOut = (s: string) => s.toLowerCase() as "early" | "late" | "flexible";
export const sleepIn = (s: string) => s.toUpperCase();
export const holdStatusOut = (s: string, expiresAt?: DbDate) => {
  const st = s.toLowerCase() as "active" | "confirmed" | "released" | "expired";
  if (st === "active" && expiresAt && new Date(expiresAt as string) <= new Date()) return "expired" as const;
  return st;
};
export const holdStatusIn = (s: string) => s.toUpperCase();
export const reportStatusOut = (s: string) => s.toLowerCase() as "open" | "dismissed" | "hidden";
export const brokerStatusOut = (s: string) => s.toLowerCase() as "trial" | "active" | "suspended";
export const brokerStatusIn = (s: string) => s.toUpperCase();

export const mapListing = (l: Row) => ({
  id: l.id, status: listingStatusOut(l.status), verified: l.verified || undefined,
  posterName: l.posterName, phone: l.phone, area: l.area,
  type: listingTypeOut(l.type), gender: genderOut(l.gender),
  rent: l.rent, utility: l.utility, advanceMonths: l.advanceMonths,
  availableDate: isoDate(l.availableDate), details: l.details ?? undefined,
  createdAt: isoDate(l.createdAt),
});
export const mapLead = (l: Row) => ({
  id: l.id, listingTitle: l.listingTitle, seatId: l.seatId ?? undefined,
  name: l.name, phone: l.phone, stage: leadStageOut(l.stage), date: isoDate(l.createdAt),
});
export const mapWaitlist = (w: Row) => ({
  id: w.id, name: w.name, phone: w.phone, area: w.area, budget: w.budget,
  type: listingTypeOut(w.type), gender: genderOut(w.gender), date: isoDate(w.createdAt),
});
export const mapAnnouncement = (a: Row) => ({
  id: a.id, title: a.title, body: a.body,
  buildingId: a.buildingId ?? undefined, date: isoDate(a.createdAt),
});
export const mapExpense = (e: Row) => ({
  id: e.id, buildingId: e.buildingId, category: expenseCatOut(e.category),
  amount: e.amount, date: isoDate(e.date), note: e.note ?? undefined,
});
export const mapMeterReading = (m: Row) => ({
  id: m.id, buildingId: m.buildingId, roomId: m.roomId, month: m.month,
  units: m.units, rate: m.rate, amount: m.amount, date: isoDate(m.date),
});
export const mapRoommate = (r: Row) => ({
  id: r.id, name: r.name, phone: r.phone, batch: r.batch ?? "",
  department: r.department ?? "", budget: r.budget, area: r.area,
  smoking: !!r.smoking, sleep: sleepOut(r.sleep), gender: genderOut(r.gender),
  date: isoDate(r.createdAt), sample: r.sample || undefined,
});
export const mapReport = (r: Row) => ({
  id: r.id, feedItemId: r.feedItemId, listingId: r.listingId ?? undefined,
  seatId: r.seatId ?? undefined, title: r.title, reason: r.reason,
  reporterName: r.reporterName ?? undefined, reporterPhone: r.reporterPhone ?? undefined,
  status: reportStatusOut(r.status), date: isoDate(r.createdAt),
});
export const mapHold = (h: Row) => ({
  id: h.id, feedItemId: h.feedItemId, listingId: h.listingId ?? undefined,
  seatId: h.seatId ?? undefined, title: h.title, name: h.name, phone: h.phone,
  tokenAmount: h.tokenAmount, status: holdStatusOut(h.status, h.expiresAt),
  createdAt: typeof h.createdAt === "string" ? h.createdAt : h.createdAt?.toISOString?.() ?? "",
  expiresAt: typeof h.expiresAt === "string" ? h.expiresAt : h.expiresAt?.toISOString?.() ?? "",
});

/** Extend a mapped core workspace with feed/operations collections. */
export function mapWorkspaceExtras(input: {
  listings?: Row[]; leads?: Row[]; waitlist?: Row[]; announcements?: Row[];
  expenses?: Row[]; meterReadings?: Row[]; roommates?: Row[]; reports?: Row[];
  holds?: Row[]; hiddenFeedIds?: string[];
}) {
  return {
    listings: (input.listings ?? []).map(mapListing),
    leads: (input.leads ?? []).map(mapLead),
    waitlist: (input.waitlist ?? []).map(mapWaitlist),
    announcements: (input.announcements ?? []).map(mapAnnouncement),
    expenses: (input.expenses ?? []).map(mapExpense),
    meterReadings: (input.meterReadings ?? []).map(mapMeterReading),
    roommates: (input.roommates ?? []).map(mapRoommate),
    reports: (input.reports ?? []).map(mapReport),
    holds: (input.holds ?? []).map(mapHold),
    hiddenFeedIds: input.hiddenFeedIds ?? [],
  };
}

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
export const monthNameLabel = (d: Date) => `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;

/**
 * Public To-Let feed items from DB rows — mirrors lib/feed.ts feedItems()
 * for the server (no resident identities; freeing seats only say next month).
 */
export function mapPublicFeed(input: {
  buildings: Row[]; rooms: Row[]; seats: Row[]; tenants: Row[];
  listings: Row[]; holds: Row[]; hiddenFeedIds?: string[]; now?: Date;
}) {
  const now = input.now ?? new Date();
  const held = new Set(input.holds
    .filter((h) => h.status === "ACTIVE" && new Date(h.expiresAt) > now)
    .map((h) => h.feedItemId));
  const hidden = new Set(input.hiddenFeedIds ?? []);
  const tenantById = new Map(input.tenants.map((t) => [t.id, t]));
  const roomById = new Map(input.rooms.map((r) => [r.id, r]));
  const buildingById = new Map(input.buildings.map((b) => [b.id, b]));
  const nextMonth = monthNameLabel(new Date(now.getFullYear(), now.getMonth() + 1, 1));
  const items: Row[] = [];

  for (const seat of input.seats) {
    const tenant = seat.tenantId ? tenantById.get(seat.tenantId) : undefined;
    const freeing = tenant?.status === "NOTICE";
    if (seat.tenantId && !freeing) continue;
    const room = roomById.get(seat.roomId);
    const building = room && buildingById.get(room.buildingId);
    if (!room || !building) continue;
    const seatPart = room.mode === "SEAT" ? ` · Seat ${seat.label}` : "";
    const flatPart = room.flat ? ` · ${room.flat}` : "";
    items.push({
      id: `seat-${seat.id}`, source: "seat", seatId: seat.id, buildingId: building.id,
      verified: !!building.listingsVerified, held: held.has(`seat-${seat.id}`),
      utilityMeter: building.utilityMode === "METER",
      title: `${building.name} · Room ${room.number}${flatPart}${seatPart}`,
      area: building.area, type: room.mode === "WHOLE" ? "room" : "seat",
      gender: genderOut(building.gender ?? "ANY"), rent: seat.rent,
      utility: building.utilityMode === "SEPARATE" ? building.utilityAmount : 0,
      advanceMonths: building.advanceMonths,
      availableLabel: freeing ? nextMonth : "Now", availableNow: !freeing,
      contactName: building.name, contactPhone: building.bkashNumber ?? "",
    });
  }
  for (const l of input.listings) {
    if (l.status !== "PUBLISHED") continue;
    const avail = new Date(l.availableDate);
    const availableNow = avail <= now;
    items.push({
      id: `listing-${l.id}`, source: "listing", listingId: l.id,
      verified: !!l.verified, held: held.has(`listing-${l.id}`), utilityMeter: false,
      title: `${l.type === "SEAT" ? "Seat" : "Room"} in ${l.area}`,
      area: l.area, type: listingTypeOut(l.type), gender: genderOut(l.gender),
      rent: l.rent, utility: l.utility, advanceMonths: l.advanceMonths,
      availableLabel: availableNow ? "Now" : avail.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
      availableNow, contactName: l.posterName, contactPhone: l.phone,
      details: l.details ?? undefined,
    });
  }
  return items.filter((i) => !hidden.has(i.id))
    .sort((a, b) => Number(b.availableNow) - Number(a.availableNow) || a.rent - b.rent);
}

/** Super Admin manager row with counts + subscription (client BrokerAccount shape + extras). */
export function mapAdminManager(input: {
  broker: Row; buildings: number; seats: number; tenants: number;
  subscription?: Row | null;
}) {
  const b = input.broker;
  const sub = input.subscription;
  return {
    id: b.id, name: b.name, area: b.area ?? "—", phone: b.phone,
    buildings: input.buildings, tenants: input.tenants, seats: input.seats,
    status: brokerStatusOut(b.status), joined: isoDate(b.createdAt),
    subscription: sub ? {
      status: String(sub.status).toLowerCase(), pricePerSeat: sub.pricePerSeat,
      trialEndsAt: sub.trialEndsAt ? isoDate(sub.trialEndsAt) : undefined,
      monthlyBill: input.seats * (sub.pricePerSeat ?? 5),
    } : undefined,
  };
}
