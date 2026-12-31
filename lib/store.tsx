"use client";

import {
  billStatusCalc,
  billTotalParts,
  lateFeeFor,
  meterShare,
  seatRentFromRoom,
  taka as takaCalc,
} from "./calc";

/**
 * VaraKhata local data layer.
 *
 * Demo mode: everything lives in localStorage. Live mode (DATABASE_URL set):
 * manager workspace loads from /api/workspace and every change persists via
 * /api/mutations; public feed writes go to /api/public/actions. Shapes
 * mirror the database models: Manager -> Building -> Floor -> Room -> Seat.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

/* ---------------------------------- types --------------------------------- */

export type RoomMode = "whole" | "seat";
export type UtilityMode = "included" | "separate" | "meter";
export type PaymentMethod = "bkash" | "cash" | "bank";
export type PaymentStatus = "approved" | "pending";
export type TenantStatus = "active" | "notice" | "left";

export interface Building {
  id: string;
  name: string;
  area: string;
  address?: string;
  /** Advance policy: 0, 1 or 2 months. */
  advanceMonths: number;
  utilityMode: UtilityMode;
  /** Per seat, when utilityMode is "separate". */
  utilityAmount: number;
  /** Taka per unit when utilityMode is "meter". */
  meterRate?: number;
  /** Broker verified badge on this building's public listings. */
  listingsVerified?: boolean;
  /** Day of month rent is due by. */
  deadlineDay: number;
  /** Late fee amount; 0 disables it. */
  lateFee: number;
  bkashNumber?: string;
  /** Who the building is for — used by the public To-Let feed. */
  gender?: "male" | "female" | "any";
  /** Note from the last rent increase, e.g. "Rent increased from Feb 2027". */
  rentIncreaseNote?: string;
  /** Resident join code, e.g. FAISAL01 — manager name + building serial. */
  joinCode?: string;
}

export interface Floor {
  id: string;
  buildingId: string;
  number: number;
}

export interface Room {
  id: string;
  buildingId: string;
  floorId: string;
  /** Optional flat label, e.g. "Flat A". */
  flat?: string;
  number: string;
  mode: RoomMode;
  /** Whole-room rent. Seat rents are derived from this, then editable. */
  rent: number;
}

export interface Seat {
  id: string;
  roomId: string;
  label: string;
  rent: number;
  tenantId?: string;
  /** True when broker edited this seat rent by hand — bulk increases skip it. */
  rentManual?: boolean;
}

export interface Tenant {
  id: string;
  name: string;
  phone: string;
  fatherName: string;
  fatherPhone: string;
  bkash?: string;
  facebook?: string;
  nid?: string;
  seatId: string;
  moveIn: string; // ISO date
  advancePaid: number;
  status: TenantStatus;
}

export interface Bill {
  id: string;
  tenantId: string;
  seatId: string;
  buildingId: string;
  month: string; // YYYY-MM
  rent: number;
  utility: number;
  lateFee: number;
  lateFeeWaived: boolean;
}

export interface Payment {
  id: string;
  billId: string;
  amount: number;
  method: PaymentMethod;
  trxId?: string;
  status: PaymentStatus;
  date: string; // ISO date
}

export interface InviteSubmission {
  name: string;
  phone: string;
  fatherName: string;
  fatherPhone: string;
  bkash?: string;
  facebook?: string;
}

export type InviteStatus = "open" | "submitted" | "used" | "rejected";

export interface Invite {
  id: string;
  code: string;
  seatId: string;
  /** Building join code used, when the resident came via code entry. */
  viaBuildingCode?: string;
  status: InviteStatus;
  createdAt: string;
  submission?: InviteSubmission;
}

export type BrokerStatus = "trial" | "active" | "suspended";

/** Sample broker accounts for the Super Admin preview. */
export interface BrokerAccount {
  id: string;
  name: string;
  area: string;
  phone: string;
  buildings: number;
  tenants: number;
  seats: number;
  status: BrokerStatus;
  joined: string;
}

export interface Complaint {
  id: string;
  tenantId: string;
  text: string;
  status: "open" | "resolved";
  date: string;
}

export type ListingType = "seat" | "room";
export type Gender = "male" | "female" | "any";

/** A public To-Let listing posted by anyone (or a sample area listing). */
export interface Listing {
  id: string;
  status: "published" | "pending" | "rejected" | "hidden";
  verified?: boolean;
  posterName: string;
  phone: string;
  area: string;
  type: ListingType;
  gender: Gender;
  rent: number;
  utility: number;
  advanceMonths: number;
  availableDate: string; // ISO date
  details?: string;
  createdAt: string;
}

export type LeadStage = "interested" | "visited" | "booked";

/** A student interested in a listing/seat — broker pipeline. */
export interface Lead {
  id: string;
  listingTitle: string;
  listingId?: string;
  seatId?: string;
  name: string;
  phone: string;
  stage: LeadStage;
  date: string;
}

/** Seat alert / waitlist entry from the public feed. */
export interface WaitlistEntry {
  id: string;
  name: string;
  phone: string;
  area: string;
  budget: number;
  type: ListingType;
  gender: Gender;
  date: string;
}

/** Broker broadcast to all tenants or one building. */
export interface Announcement {
  id: string;
  title: string;
  body: string;
  buildingId?: string; // undefined = all buildings
  date: string;
}

export type ExpenseCategory =
  | "repair"
  | "cleaning"
  | "electricity"
  | "water"
  | "other";

export interface Expense {
  id: string;
  buildingId: string;
  category: ExpenseCategory;
  amount: number;
  date: string; // ISO date
  note?: string;
}

export interface MeterReading {
  id: string; buildingId: string; roomId: string; month: string;
  units: number; rate: number; amount: number; date: string;
}
export type SleepSchedule = "early" | "late" | "flexible";
export interface RoommateProfile {
  id: string; name: string; phone: string; batch: string; department: string;
  budget: number; area: string; smoking: boolean; sleep: SleepSchedule;
  gender: Gender; date: string; sample?: boolean;
}
export interface ListingReport {
  id: string; feedItemId: string; listingId?: string; seatId?: string;
  title: string; reason: string; reporterName?: string; reporterPhone?: string;
  status: "open" | "dismissed" | "hidden"; date: string;
}
export type HoldStatus = "active" | "confirmed" | "released" | "expired";
export interface BookingHold {
  id: string; feedItemId: string; listingId?: string; seatId?: string;
  title: string; name: string; phone: string; tokenAmount: number;
  status: HoldStatus; createdAt: string; expiresAt: string;
}

/** Broker profile + defaults, edited in Settings. */
export interface BrokerProfile {
  name: string;
  phone: string;
  bkashNumber: string;
  bankDetails: string;
  defaultDeadlineDay: number;
  defaultLateFee: number;
}

export interface State {
  profile: BrokerProfile;
  buildings: Building[];
  floors: Floor[];
  rooms: Room[];
  seats: Seat[];
  tenants: Tenant[];
  bills: Bill[];
  payments: Payment[];
  complaints: Complaint[];
  invites: Invite[];
  brokers: BrokerAccount[];
  listings: Listing[];
  leads: Lead[];
  waitlist: WaitlistEntry[];
  announcements: Announcement[];
  expenses: Expense[];
  meterReadings: MeterReading[];
  roommates: RoommateProfile[];
  reports: ListingReport[];
  holds: BookingHold[];
  hiddenFeedIds: string[];
  onboardingDismissed: boolean;
}

/* --------------------------------- helpers -------------------------------- */

export const uid = () =>
  Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

export const taka = takaCalc;

/** Normalise a building join code: uppercase, no spaces/dashes. */
export const normalizeJoinCode = (code: string) =>
  code.toUpperCase().replace(/[^A-Z0-9]/g, "");

/** FAISAL01-style code from manager name + serial, unique among buildings. */
export function makeJoinCode(managerName: string, buildings: Building[]): string {
  const base =
    managerName.replace(/^(md\.?|mohammad|muhammad)\s+/i, "").split(/\s+/)[0]
      ?.replace(/[^A-Za-z]/g, "").toUpperCase() || "HOME";
  const taken = new Set(buildings.map((b) => normalizeJoinCode(b.joinCode ?? "")));
  for (let n = 1; n < 1000; n++) {
    const code = `${base}${String(n).padStart(2, "0")}`;
    if (!taken.has(code)) return code;
  }
  return `${base}${Date.now() % 10000}`;
}

/** Give every building a join code (migration for older saved data). */
export function ensureJoinCodes(state: State): State {
  if (state.buildings.every((b) => b.joinCode)) return state;
  const buildings = [...state.buildings];
  for (let i = 0; i < buildings.length; i++) {
    if (!buildings[i].joinCode) {
      buildings[i] = { ...buildings[i], joinCode: makeJoinCode(state.profile.name, buildings) };
    }
  }
  return { ...state, buildings };
}

export const monthKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

export const monthLabel = (key: string) => {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
  });
};

export function billTotal(b: Bill) {
  return billTotalParts(b);
}

export function billPaid(state: State, billId: string) {
  return state.payments
    .filter((p) => p.billId === billId && p.status === "approved")
    .reduce((s, p) => s + p.amount, 0);
}

export function billPending(state: State, billId: string) {
  return state.payments.filter(
    (p) => p.billId === billId && p.status === "pending",
  );
}

export type BillStatus = "paid" | "partial" | "due" | "overdue" | "pending";

export function billStatus(state: State, b: Bill): BillStatus {
  const building = state.buildings.find((x) => x.id === b.buildingId);
  return billStatusCalc({
    total: billTotal(b),
    paid: billPaid(state, b.id),
    hasPending: billPending(state, b.id).length > 0,
    month: b.month,
    deadlineDay: building?.deadlineDay ?? 12,
  });
}

export function seatLocation(state: State, seatId: string) {
  const seat = state.seats.find((s) => s.id === seatId);
  const room = seat && state.rooms.find((r) => r.id === seat.roomId);
  const building =
    room && state.buildings.find((b) => b.id === room.buildingId);
  if (!seat || !room) return "—";
  const seatPart = room.mode === "seat" ? ` · Seat ${seat.label}` : "";
  const flatPart = room.flat ? ` · ${room.flat}` : "";
  return `${building?.name ?? ""} · Room ${room.number}${flatPart}${seatPart}`;
}

/* ----------------------------------- seed --------------------------------- */

const FIRST = [
  "Rakib", "Sakib", "Tanvir", "Hasan", "Ariful", "Naimul", "Mehedi", "Shakib",
  "Fahim", "Imran", "Rifat", "Sabbir", "Touhid", "Arman", "Shanto", "Rasel",
  "Sumon", "Kamal", "Jahid", "Rony", "Alamin", "Foysal", "Shakil", "Mamun",
  "Rubel", "Sajib", "Tarek", "Nahid", "Ashik", "Biplob", "Shuvo", "Raju",
  "Palash", "Nayan", "Sourav", "Akash", "Rimon", "Shihab", "Tamim", "Firoz",
  "Hridoy", "Siam", "Anik", "Rafi", "Sohan", "Emon", "Nabil", "Zahid",
];
const LAST = [
  "Hasan", "Rahman", "Ahmed", "Mahmud", "Islam", "Karim", "Hossain", "Ali",
  "Chowdhury", "Sarker", "Mia", "Uddin", "Khan", "Das", "Barua", "Sheikh",
];

function seedState(): State {
  const building: Building = {
    id: "b1",
    name: "Haji Villa",
    area: "Dattapara",
    advanceMonths: 1,
    utilityMode: "separate",
    utilityAmount: 250,
    deadlineDay: 12,
    lateFee: 100,
    bkashNumber: "01712-345678",
    gender: "male",
    joinCode: "FAISAL01",
  };
  const floors: Floor[] = [];
  const rooms: Room[] = [];
  const seats: Seat[] = [];
  const tenants: Tenant[] = [];
  const bills: Bill[] = [];
  const payments: Payment[] = [];

  const month = monthKey();
  let tIndex = 0;

  for (let f = 1; f <= 6; f++) {
    const floor: Floor = { id: `f${f}`, buildingId: "b1", number: f };
    floors.push(floor);
    for (let r = 1; r <= 5; r++) {
      const roomRent = 5000 + f * 200 + (r % 3) * 500;
      const room: Room = {
        id: `r${f}${r}`,
        buildingId: "b1",
        floorId: floor.id,
        number: `${f}0${r}`,
        mode: "seat",
        rent: roomRent,
      };
      rooms.push(room);
      for (let s = 0; s < 2; s++) {
        const seat: Seat = {
          id: `s${f}${r}${s}`,
          roomId: room.id,
          label: s === 0 ? "A" : "B",
          rent: Math.round(roomRent / 2),
        };
        seats.push(seat);

        // Leave a few seats vacant so the dashboard shows real vacancy.
        const vacant = (f * 5 + r + s) % 9 === 0;
        if (vacant) continue;

        const name = `${FIRST[tIndex % FIRST.length]} ${LAST[tIndex % LAST.length]}`;
        const tenant: Tenant = {
          id: `t${tIndex}`,
          name,
          phone: `017${String(10000000 + tIndex * 137913).slice(0, 8)}`,
          fatherName: `${FIRST[(tIndex + 7) % FIRST.length]} ${LAST[(tIndex + 3) % LAST.length]}`,
          fatherPhone: `018${String(20000000 + tIndex * 91827).slice(0, 8)}`,
          bkash: `017${String(10000000 + tIndex * 137913).slice(0, 8)}`,
          seatId: seat.id,
          moveIn: "2026-09-01",
          advancePaid: seat.rent,
          status: tIndex === 5 || tIndex === 23 ? "notice" : "active",
        };
        seat.tenantId = tenant.id;
        tenants.push(tenant);

        const bill: Bill = {
          id: `bill${tIndex}`,
          tenantId: tenant.id,
          seatId: seat.id,
          buildingId: "b1",
          month,
          rent: seat.rent,
          utility: building.utilityAmount,
          lateFee: 0,
          lateFeeWaived: false,
        };
        bills.push(bill);

        // Payment pattern: most paid, some partial, a few pending TrxID, rest due.
        const pattern = tIndex % 10;
        const total = billTotal(bill);
        if (pattern <= 6) {
          payments.push({
            id: `p${tIndex}`,
            billId: bill.id,
            amount: total,
            method: pattern % 3 === 0 ? "cash" : "bkash",
            trxId: pattern % 3 === 0 ? undefined : `9HX${100000 + tIndex * 7717}`,
            status: "approved",
            date: `${month}-0${1 + (tIndex % 8)}`,
          });
        } else if (pattern === 7) {
          payments.push({
            id: `p${tIndex}`,
            billId: bill.id,
            amount: Math.round(total / 2),
            method: "bkash",
            trxId: `9HX${200000 + tIndex * 7717}`,
            status: "approved",
            date: `${month}-05`,
          });
        } else if (pattern === 8) {
          payments.push({
            id: `p${tIndex}`,
            billId: bill.id,
            amount: total,
            method: "bkash",
            trxId: `9HX${300000 + tIndex * 7717}`,
            status: "pending",
            date: `${month}-09`,
          });
        }
        tIndex++;
      }
    }
  }

  return {
    profile: {
      name: "Faisal Rahman",
      phone: "01712-345678",
      bkashNumber: "01712-345678",
      bankDetails: "",
      defaultDeadlineDay: 12,
      defaultLateFee: 100,
    },
    invites: [],
    brokers: [
      { id: "br1", name: "Md. Jalal Uddin", area: "Charabag", phone: "01711-223344", buildings: 2, tenants: 148, seats: 160, status: "active", joined: "2026-11-04" },
      { id: "br2", name: "Shahidul Islam", area: "Changao", phone: "01819-556677", buildings: 1, tenants: 72, seats: 80, status: "trial", joined: "2026-12-18" },
      { id: "br3", name: "Abdul Karim", area: "Dattapara", phone: "01914-889900", buildings: 3, tenants: 231, seats: 244, status: "active", joined: "2026-10-21" },
      { id: "br4", name: "Nasir Ahmed", area: "Kumkumari", phone: "01675-112233", buildings: 1, tenants: 38, seats: 44, status: "suspended", joined: "2026-12-02" },
    ],
    buildings: [building],
    floors,
    rooms,
    seats,
    tenants,
    bills,
    payments,
    complaints: [
      {
        id: "c1",
        tenantId: tenants[3]?.id ?? "",
        text: "Water pressure is very low on the 3rd floor since yesterday.",
        status: "open",
        date: `${month}-08`,
      },
      {
        id: "c2",
        tenantId: tenants[10]?.id ?? "",
        text: "Staircase light on floor 5 is not working.",
        status: "open",
        date: `${month}-09`,
      },
    ],
    listings: [
      { id: "l1", status: "published", posterName: "Shahidul Islam", phone: "01819-556677", area: "Changao", type: "seat", gender: "male", rent: 2600, utility: 200, advanceMonths: 1, availableDate: `${month}-01`, details: "2 seats in one room, attached bath, near DIU gate.", createdAt: `${month}-03` },
      { id: "l2", status: "published", posterName: "Fatema Begum", phone: "01725-334455", area: "Charabag", type: "seat", gender: "female", rent: 3000, utility: 0, advanceMonths: 1, availableDate: `${month}-01`, details: "Female mess, 3 seats, cooking facility, utility included.", createdAt: `${month}-04` },
      { id: "l3", status: "published", posterName: "Abdul Karim", phone: "01914-889900", area: "Dattapara", type: "room", gender: "male", rent: 6500, utility: 400, advanceMonths: 2, availableDate: `${month}-15`, details: "Whole room for 2-3 students, balcony, 4th floor.", createdAt: `${month}-05` },
      { id: "l4", status: "published", posterName: "Nasrin Akter", phone: "01675-998877", area: "Kumkumari", type: "room", gender: "female", rent: 8000, utility: 500, advanceMonths: 1, availableDate: `${month}-01`, details: "2-room flat share for female students, secure building.", createdAt: `${month}-06` },
    ],
    leads: [
      { id: "lead1", listingTitle: "Haji Villa · Dattapara seat", name: "Rifat Chowdhury", phone: "01755-112233", stage: "interested", date: `${month}-07` },
      { id: "lead2", listingTitle: "Seat in Changao", name: "Sabbir Ahmed", phone: "01866-445566", stage: "visited", date: `${month}-05` },
    ],
    waitlist: [
      { id: "w1", name: "Tanvir Islam", phone: "01777-889900", area: "Dattapara", budget: 3000, type: "seat", gender: "male", date: `${month}-06` },
      { id: "w2", name: "Sharmin Akter", phone: "01988-112244", area: "Charabag", budget: 3200, type: "seat", gender: "female", date: `${month}-08` },
    ],
    announcements: [
      { id: "a1", title: "Water tank cleaning", body: "Water supply will be off on Friday 10 AM – 12 PM for tank cleaning. Please store water in advance.", date: `${month}-08` },
    ],
    expenses: [
      { id: "e1", buildingId: "b1", category: "cleaning", amount: 4500, date: `${month}-02`, note: "Staircase + common areas, monthly" },
      { id: "e2", buildingId: "b1", category: "electricity", amount: 3800, date: `${month}-04`, note: "Common meter bill" },
      { id: "e3", buildingId: "b1", category: "repair", amount: 2200, date: `${month}-06`, note: "Water pump servicing" },
      { id: "e4", buildingId: "b1", category: "water", amount: 1500, date: `${month}-03`, note: "WASA bill" },
    ],
    meterReadings: [],
    roommates: [
      { id: "rm1", name: "Ariful Hasan", phone: "01711-445566", batch: "42", department: "Software Engineering", budget: 3000, area: "Dattapara", smoking: false, sleep: "early", gender: "male", date: `${month}-05`, sample: true },
      { id: "rm2", name: "Naimul Rahman", phone: "01822-667788", batch: "42", department: "CSE", budget: 3200, area: "Dattapara", smoking: false, sleep: "flexible", gender: "male", date: `${month}-06`, sample: true },
      { id: "rm3", name: "Mehedi Ahmed", phone: "01933-889900", batch: "41", department: "Software Engineering", budget: 2800, area: "Changao", smoking: true, sleep: "late", gender: "male", date: `${month}-04`, sample: true },
      { id: "rm4", name: "Sharmin Akter", phone: "01988-112244", batch: "43", department: "BBA", budget: 3200, area: "Charabag", smoking: false, sleep: "early", gender: "female", date: `${month}-08`, sample: true },
      { id: "rm5", name: "Farhana Islam", phone: "01744-556677", batch: "43", department: "English", budget: 3000, area: "Charabag", smoking: false, sleep: "flexible", gender: "female", date: `${month}-07`, sample: true },
      { id: "rm6", name: "Tanvir Islam", phone: "01777-889900", batch: "44", department: "EEE", budget: 3000, area: "Dattapara", smoking: false, sleep: "late", gender: "male", date: `${month}-06`, sample: true },
    ],
    reports: [],
    holds: [],
    hiddenFeedIds: [],
    onboardingDismissed: false,
  };
}

/* ---------------------------------- store --------------------------------- */

const STORAGE_KEY = "varakhata-state-v1";

interface Store {
  state: State;
  ready: boolean;
  /** "live" when DATABASE_URL is set and a manager session loaded the workspace from the API. */
  mode: "demo" | "live";
  /** True when the database is connected at all (public feed/actions go to the API). */
  dbLive: boolean;
  addBuilding: (b: Omit<Building, "id">) => string;
  updateBuilding: (id: string, patch: Partial<Building>) => void;
  addRoomsBulk: (input: {
    buildingId: string;
    floorNumber: number;
    flat?: string;
    from: number;
    to: number;
    rent: number;
    mode: RoomMode;
    seatsPerRoom: number;
  }) => number;
  updateSeatRent: (seatId: string, rent: number) => void;
  addTenant: (t: Omit<Tenant, "id" | "status">) => void;
  setTenantStatus: (tenantId: string, status: TenantStatus) => void;
  generateBills: (month: string) => number;
  recordPayment: (p: Omit<Payment, "id" | "date">) => Payment;
  createInvite: (seatId: string) => Invite;
  submitInvite: (code: string, submission: InviteSubmission) => boolean;
  submitBuildingJoin: (input: { buildingCode: string; seatId: string; submission: InviteSubmission }) => "ok" | "bad-code" | "seat-taken" | "duplicate-phone";
  approveInvite: (inviteId: string) => void;
  rejectInvite: (inviteId: string) => void;
  setBrokerStatus: (brokerId: string, status: BrokerStatus) => void;
  setPaymentStatus: (paymentId: string, status: PaymentStatus | "rejected") => void;
  waiveLateFee: (billId: string) => void;
  applyLateFees: (month: string) => number;
  addComplaint: (tenantId: string, text: string) => void;
  resolveComplaint: (id: string) => void;
  addLead: (l: Omit<Lead, "id" | "date" | "stage">) => void;
  setLeadStage: (leadId: string, stage: LeadStage) => void;
  deleteLead: (leadId: string) => void;
  submitListing: (l: Omit<Listing, "id" | "status" | "createdAt">) => void;
  moderateListing: (listingId: string, status: Listing["status"]) => void;
  addWaitlist: (w: Omit<WaitlistEntry, "id" | "date">) => void;
  deleteWaitlist: (id: string) => void;
  addAnnouncement: (a: Omit<Announcement, "id" | "date">) => void;
  deleteAnnouncement: (id: string) => void;
  sendDueReminder: (buildingId?: string) => void;
  addExpense: (e: Omit<Expense, "id">) => void;
  deleteExpense: (id: string) => void;
  resetSample: () => void;
  updateProfile: (patch: Partial<BrokerProfile>) => void;
  importState: (next: State) => boolean;
  applyMeterReadings: (input: { buildingId: string; month: string; rate: number; unitsByRoom: Record<string, number> }) => number;
  addRoommate: (r: Omit<RoommateProfile, "id" | "date" | "sample">) => RoommateProfile;
  reportListing: (r: Omit<ListingReport, "id" | "status" | "date">) => void;
  resolveReport: (reportId: string, action: "dismissed" | "hidden") => void;
  setListingVerified: (listingId: string, verified: boolean) => void;
  createHold: (h: Omit<BookingHold, "id" | "status" | "createdAt" | "expiresAt">) => boolean;
  setHoldStatus: (holdId: string, status: HoldStatus) => void;
  dismissOnboarding: () => void;
  applyRentIncrease: (input: {
    buildingId: string;
    mode: "percent" | "fixed";
    value: number;
    effectiveMonth: string;
  }) => number;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(() => seedState());
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<"demo" | "live">("demo");
  const [dbLive, setDbLive] = useState(false);
  const dbLiveRef = useRef(false);
  const [toast, setToast] = useState("");
  const modeRef = useRef<"demo" | "live">("demo");
  const stateRef = useRef(state);
  stateRef.current = state;

  /**
   * Live mode: the UI already applied the change optimistically; persist it
   * via the API and roll back + toast if the server rejects it.
   */
  const sync = useCallback((type: string, payload: unknown, snapshot: State) => {
    if (modeRef.current !== "live") return;
    fetch("/api/mutations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, payload }),
    })
      .then(async (res) => {
        if (res.ok) return;
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Save failed");
      })
      .catch((e: Error) => {
        setState(snapshot);
        setToast(`Could not save: ${e.message} — change rolled back.`);
        window.setTimeout(() => setToast(""), 5000);
      });
  }, []);

  /** Public no-login writes (To-Let feed etc.) when DB is live but no manager session. */
  const syncPublic = useCallback((type: string, payload: unknown, snapshot: State) => {
    if (!dbLiveRef.current || modeRef.current === "live") return;
    fetch("/api/public/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, payload }),
    })
      .then(async (res) => {
        if (res.ok) return;
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Save failed");
      })
      .catch((e: Error) => {
        setState(snapshot);
        setToast(`Could not save: ${e.message} — change rolled back.`);
        window.setTimeout(() => setToast(""), 5000);
      });
  }, []);

  /** Manager mutation when signed in, public action otherwise (both no-op in demo). */
  const syncAny = useCallback((type: string, payload: unknown, snapshot: State) => {
    if (modeRef.current === "live") sync(type, payload, snapshot);
    else syncPublic(type, payload, snapshot);
  }, [sync, syncPublic]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const health = await fetch("/api/health").then((r) => r.json()).catch(() => null);
        if (health?.mode === "live") {
          dbLiveRef.current = true;
          if (!cancelled) setDbLive(true);
          const session = await fetch("/api/auth/session").then((r) => r.json()).catch(() => null);
          if (session?.user?.id) {
            const res = await fetch("/api/workspace");
            if (res.ok && !cancelled) {
              const { workspace } = await res.json();
              const seed = seedState();
              modeRef.current = "live";
              setMode("live");
              setState({
                ...seed, ...workspace,
                brokers: [], onboardingDismissed: true,
              });
              setReady(true);
              return;
            }
          }
        }
      } catch { /* fall through to demo */ }
      if (!cancelled) loadDemo();
    })();
    function loadDemo() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as State;
        const seed = seedState();
        setState(ensureJoinCodes({
          ...seed,
          ...parsed,
          invites: parsed.invites ?? [],
          brokers: parsed.brokers ?? seed.brokers,
          listings: parsed.listings ?? seed.listings,
          leads: parsed.leads ?? seed.leads,
          waitlist: parsed.waitlist ?? seed.waitlist,
          announcements: parsed.announcements ?? seed.announcements,
          expenses: parsed.expenses ?? seed.expenses,
          meterReadings: parsed.meterReadings ?? [],
          roommates: parsed.roommates ?? seed.roommates,
          reports: parsed.reports ?? [],
          holds: parsed.holds ?? [],
          hiddenFeedIds: parsed.hiddenFeedIds ?? [],
          onboardingDismissed: parsed.onboardingDismissed ?? false,
          profile: { ...seed.profile, ...(parsed.profile ?? {}) },
        }));
      }
    } catch {
      /* corrupted storage falls back to seed */
    }
    setReady(true);
    }
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (ready && modeRef.current === "demo")
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state, ready]);

  const addBuilding = useCallback((b: Omit<Building, "id">) => {
    const snap = stateRef.current;
    const id = uid();
    setState((s) => ({
      ...s,
      buildings: [
        ...s.buildings,
        { ...b, id, joinCode: b.joinCode ? normalizeJoinCode(b.joinCode) : makeJoinCode(s.profile.name, s.buildings) },
      ],
    }));
    sync("building.create", { ...b, id, joinCode: b.joinCode ? normalizeJoinCode(b.joinCode) : makeJoinCode(snap.profile.name, snap.buildings) }, snap);
    return id;
  }, [sync]);

  const updateBuilding = useCallback((id: string, patch: Partial<Building>) => {
    const snap = stateRef.current;
    setState((s) => ({
      ...s,
      buildings: s.buildings.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    }));
    sync("building.update", { id, patch }, snap);
  }, [sync]);

  const addRoomsBulk: Store["addRoomsBulk"] = useCallback((input) => {
    const snap = stateRef.current;
    let created = 0;
    const syncFloor: { current: Floor | null } = { current: null };
    const syncRooms: Room[] = [];
    const syncSeats: Seat[] = [];
    setState((s) => {
      let floor = s.floors.find(
        (f) => f.buildingId === input.buildingId && f.number === input.floorNumber,
      );
      const floors = [...s.floors];
      if (!floor) {
        floor = { id: uid(), buildingId: input.buildingId, number: input.floorNumber };
        floors.push(floor);
      }
      const existing = new Set(
        s.rooms
          .filter((r) => r.buildingId === input.buildingId)
          .map((r) => r.number),
      );
      const rooms = [...s.rooms];
      const seats = [...s.seats];
      for (let n = input.from; n <= input.to; n++) {
        const number = String(n);
        if (existing.has(number)) continue;
        const room: Room = {
          id: uid(),
          buildingId: input.buildingId,
          floorId: floor.id,
          flat: input.flat || undefined,
          number,
          mode: input.mode,
          rent: input.rent,
        };
        rooms.push(room);
        const count = input.mode === "whole" ? 1 : Math.max(1, input.seatsPerRoom);
        for (let i = 0; i < count; i++) {
          seats.push({
            id: uid(),
            roomId: room.id,
            label: input.mode === "whole" ? "Whole room" : String.fromCharCode(65 + i),
            rent: seatRentFromRoom(input.rent, count),
          });
        }
        created++;
      }
      syncFloor.current = floor ?? null;
      syncRooms.push(...rooms.slice(s.rooms.length));
      syncSeats.push(...seats.slice(s.seats.length));
      return { ...s, floors, rooms, seats };
    });
    if (syncRooms.length)
      sync("rooms.bulk", { buildingId: input.buildingId, floor: syncFloor.current, rooms: syncRooms, seats: syncSeats }, snap);
    return created;
  }, [sync]);

  const updateSeatRent = useCallback((seatId: string, rent: number) => {
    const snap = stateRef.current;
    setState((s) => ({
      ...s,
      seats: s.seats.map((x) => (x.id === seatId ? { ...x, rent, rentManual: true } : x)),
    }));
    sync("seat.rent", { seatId, rent }, snap);
  }, [sync]);

  const addTenant: Store["addTenant"] = useCallback((t) => {
    const snap = stateRef.current;
    const tenant: Tenant = { ...t, id: uid(), status: "active" };
    setState((s) => ({
      ...s,
      tenants: [...s.tenants, tenant],
      seats: s.seats.map((x) =>
        x.id === t.seatId ? { ...x, tenantId: tenant.id } : x,
      ),
    }));
    sync("resident.add", tenant, snap);
  }, [sync]);

  const setTenantStatus = useCallback((tenantId: string, status: TenantStatus) => {
    const snap = stateRef.current;
    setState((s) => ({
      ...s,
      tenants: s.tenants.map((t) => (t.id === tenantId ? { ...t, status } : t)),
      seats:
        status === "left"
          ? s.seats.map((x) =>
              x.tenantId === tenantId ? { ...x, tenantId: undefined } : x,
            )
          : s.seats,
    }));
    sync("resident.status", { tenantId, status }, snap);
  }, [sync]);

  const generateBills = useCallback((month: string) => {
    const snap = stateRef.current;
    let created = 0;
    const newBills: Bill[] = [];
    setState((s) => {
      const bills = [...s.bills];
      for (const tenant of s.tenants) {
        if (tenant.status === "left") continue;
        if (bills.some((b) => b.tenantId === tenant.id && b.month === month)) continue;
        const seat = s.seats.find((x) => x.id === tenant.seatId);
        const room = seat && s.rooms.find((r) => r.id === seat.roomId);
        const building = room && s.buildings.find((b) => b.id === room.buildingId);
        if (!seat || !room || !building) continue;
        const bill: Bill = {
          id: uid(),
          tenantId: tenant.id,
          seatId: seat.id,
          buildingId: building.id,
          month,
          rent: seat.rent,
          utility: building.utilityMode === "separate" ? building.utilityAmount : 0,
          lateFee: 0,
          lateFeeWaived: false,
        };
        bills.push(bill);
        newBills.push(bill);
        created++;
      }
      return { ...s, bills };
    });
    if (newBills.length) sync("bills.generate", { bills: newBills }, snap);
    return created;
  }, [sync]);

  const recordPayment: Store["recordPayment"] = useCallback((p) => {
    const snap = stateRef.current;
    const payment: Payment = {
      ...p,
      id: uid(),
      date: new Date().toISOString().slice(0, 10),
    };
    setState((s) => ({ ...s, payments: [...s.payments, payment] }));
    // Manager/caretaker-recorded payment. Residents submit TrxID publicly
    // via /api/public/trxid (building code + phone) — see building page.
    sync("payment.record", payment, snap);
    return payment;
  }, [sync]);

  const createInvite: Store["createInvite"] = useCallback((seatId) => {
    const invite: Invite = {
      id: uid(),
      code:
        Math.random().toString(36).slice(2, 6) +
        Math.random().toString(36).slice(2, 6),
      seatId,
      status: "open",
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setState((s) => ({ ...s, invites: [invite, ...s.invites] }));
    sync("invite.create", invite, stateRef.current);
    return invite;
  }, [sync]);

  const submitInvite: Store["submitInvite"] = useCallback((code, submission) => {
    let ok = false;
    setState((s) => {
      const invite = s.invites.find((i) => i.code === code);
      if (!invite || invite.status !== "open") return s;
      const seat = s.seats.find((x) => x.id === invite.seatId);
      if (!seat || seat.tenantId) return s;
      ok = true;
      return {
        ...s,
        invites: s.invites.map((i) =>
          i.id === invite.id ? { ...i, status: "submitted" as const, submission } : i,
        ),
      };
    });
    return ok;
  }, []);

  const submitBuildingJoin: Store["submitBuildingJoin"] = useCallback(({ buildingCode, seatId, submission }) => {
    const code = normalizeJoinCode(buildingCode);
    const building = state.buildings.find((b) => normalizeJoinCode(b.joinCode ?? "") === code);
    if (!building) return "bad-code";
    const seat = state.seats.find((x) => x.id === seatId);
    const room = seat && state.rooms.find((r) => r.id === seat.roomId);
    if (!seat || !room || room.buildingId !== building.id || seat.tenantId) return "seat-taken";
    const phone = submission.phone.replace(/\D/g, "");
    const dup = state.tenants.some((t) => t.status !== "left" && t.phone.replace(/\D/g, "") === phone)
      || state.invites.some((i) => i.status === "submitted" && i.submission?.phone.replace(/\D/g, "") === phone);
    if (dup) return "duplicate-phone";
    const invite: Invite = {
      id: uid(), code: uid(), seatId, status: "submitted",
      createdAt: new Date().toISOString().slice(0, 10), submission,
      viaBuildingCode: code,
    };
    setState((s) => {
      const liveSeat = s.seats.find((x) => x.id === seatId);
      if (!liveSeat || liveSeat.tenantId) return s; // seat taken while filling
      return { ...s, invites: [invite, ...s.invites] };
    });
    return "ok";
  }, [state]);

  const approveInvite = useCallback((inviteId: string) => {
    const snap = stateRef.current;
    const tenantId = uid();
    const billId = uid();
    setState((s) => {
      const invite = s.invites.find((i) => i.id === inviteId);
      if (!invite || invite.status !== "submitted" || !invite.submission) return s;
      const seat = s.seats.find((x) => x.id === invite.seatId);
      if (!seat || seat.tenantId) return s;
      const room = s.rooms.find((r) => r.id === seat.roomId);
      const building = room && s.buildings.find((b) => b.id === room.buildingId);
      if (!room || !building) return s;
      const tenant: Tenant = {
        id: tenantId,
        ...invite.submission,
        seatId: seat.id,
        moveIn: new Date().toISOString().slice(0, 10),
        advancePaid: seat.rent * building.advanceMonths,
        status: "active",
      };
      const month = monthKey();
      const bills = s.bills.some(
        (b) => b.tenantId === tenant.id && b.month === month,
      )
        ? s.bills
        : [
            ...s.bills,
            {
              id: billId,
              tenantId: tenant.id,
              seatId: seat.id,
              buildingId: building.id,
              month,
              rent: seat.rent,
              utility:
                building.utilityMode === "separate" ? building.utilityAmount : 0,
              lateFee: 0,
              lateFeeWaived: false,
            },
          ];
      return {
        ...s,
        tenants: [...s.tenants, tenant],
        seats: s.seats.map((x) =>
          x.id === seat.id ? { ...x, tenantId: tenant.id } : x,
        ),
        bills,
        invites: s.invites.map((i) =>
          i.id === invite.id ? { ...i, status: "used" as const } : i,
        ),
      };
    });
    sync("invite.approve", { inviteId, tenantId, billId }, snap);
  }, [sync]);

  const rejectInvite = useCallback((inviteId: string) => {
    const snap = stateRef.current;
    setState((s) => ({
      ...s,
      invites: s.invites.map((i) =>
        i.id === inviteId ? { ...i, status: "rejected" as const } : i,
      ),
    }));
    sync("invite.reject", { inviteId }, snap);
  }, [sync]);

  const setBrokerStatus = useCallback((brokerId: string, status: BrokerStatus) => {
    setState((s) => ({
      ...s,
      brokers: s.brokers.map((b) => (b.id === brokerId ? { ...b, status } : b)),
    }));
  }, []);

  const setPaymentStatus: Store["setPaymentStatus"] = useCallback(
    (paymentId, status) => {
      const snap = stateRef.current;
      setState((s) => ({
        ...s,
        payments:
          status === "rejected"
            ? s.payments.filter((p) => p.id !== paymentId)
            : s.payments.map((p) => (p.id === paymentId ? { ...p, status } : p)),
      }));
      sync("payment.status", { paymentId, status }, snap);
    },
    [sync],
  );

  const waiveLateFee = useCallback((billId: string) => {
    const snap = stateRef.current;
    setState((s) => ({
      ...s,
      bills: s.bills.map((b) =>
        b.id === billId ? { ...b, lateFeeWaived: true } : b,
      ),
    }));
    sync("bill.waiveLateFee", { billId }, snap);
  }, [sync]);

  const applyLateFees = useCallback((month: string) => {
    const snap = stateRef.current;
    let applied = 0;
    const updates: { billId: string; lateFee: number }[] = [];
    setState((s) => ({
      ...s,
      bills: s.bills.map((b) => {
        if (b.month !== month) return b;
        const building = s.buildings.find((x) => x.id === b.buildingId);
        if (!building) return b;
        const fee = lateFeeFor({
          month, deadlineDay: building.deadlineDay, fee: building.lateFee,
          alreadyCharged: b.lateFee, waived: b.lateFeeWaived,
          paid: billPaid(s, b.id), total: billTotal(b),
        });
        if (fee <= 0) return b;
        applied++;
        updates.push({ billId: b.id, lateFee: fee });
        return { ...b, lateFee: fee };
      }),
    }));
    if (updates.length) sync("bill.lateFees", { updates }, snap);
    return applied;
  }, [sync]);

  const addComplaint = useCallback((tenantId: string, text: string) => {
    const snap = stateRef.current;
    const complaint: Complaint = {
      id: uid(), tenantId, text, status: "open",
      date: new Date().toISOString().slice(0, 10),
    };
    setState((s) => ({ ...s, complaints: [complaint, ...s.complaints] }));
    sync("complaint.create", complaint, snap);
  }, [sync]);

  const resolveComplaint = useCallback((id: string) => {
    const snap = stateRef.current;
    setState((s) => ({
      ...s,
      complaints: s.complaints.map((c) =>
        c.id === id ? { ...c, status: "resolved" } : c,
      ),
    }));
    sync("complaint.resolve", { id }, snap);
  }, [sync]);

  const today = () => new Date().toISOString().slice(0, 10);

  const addLead: Store["addLead"] = useCallback((l) => {
    const snap = stateRef.current;
    const lead: Lead = { ...l, id: uid(), stage: "interested", date: today() };
    setState((s) => ({ ...s, leads: [lead, ...s.leads] }));
    syncAny("lead.create", lead, snap);
  }, [syncAny]);

  const setLeadStage = useCallback((leadId: string, stage: LeadStage) => {
    const snap = stateRef.current;
    setState((s) => ({
      ...s,
      leads: s.leads.map((l) => (l.id === leadId ? { ...l, stage } : l)),
    }));
    sync("lead.stage", { leadId, stage }, snap);
  }, [sync]);

  const deleteLead = useCallback((leadId: string) => {
    const snap = stateRef.current;
    setState((s) => ({ ...s, leads: s.leads.filter((l) => l.id !== leadId) }));
    sync("lead.delete", { leadId }, snap);
  }, [sync]);

  const submitListing: Store["submitListing"] = useCallback((l) => {
    const snap = stateRef.current;
    const listing: Listing = { ...l, id: uid(), status: "pending", createdAt: today() };
    setState((s) => ({ ...s, listings: [listing, ...s.listings] }));
    syncAny("listing.submit", listing, snap);
  }, [syncAny]);

  const moderateListing: Store["moderateListing"] = useCallback((listingId, status) => {
    const snap = stateRef.current;
    setState((s) => ({
      ...s,
      listings: s.listings.map((l) => (l.id === listingId ? { ...l, status } : l)),
    }));
    sync("listing.moderate", { listingId, status }, snap);
  }, [sync]);

  const addWaitlist: Store["addWaitlist"] = useCallback((w) => {
    const snap = stateRef.current;
    const entry: WaitlistEntry = { ...w, id: uid(), date: today() };
    setState((s) => ({ ...s, waitlist: [entry, ...s.waitlist] }));
    syncAny("waitlist.add", entry, snap);
  }, [syncAny]);

  const deleteWaitlist = useCallback((id: string) => {
    const snap = stateRef.current;
    setState((s) => ({ ...s, waitlist: s.waitlist.filter((w) => w.id !== id) }));
    sync("waitlist.delete", { id }, snap);
  }, [sync]);

  const addAnnouncement: Store["addAnnouncement"] = useCallback((a) => {
    const snap = stateRef.current;
    const announcement: Announcement = { ...a, id: uid(), date: today() };
    setState((s) => ({ ...s, announcements: [announcement, ...s.announcements] }));
    sync("announcement.create", announcement, snap);
  }, [sync]);

  const deleteAnnouncement = useCallback((id: string) => {
    const snap = stateRef.current;
    setState((s) => ({
      ...s,
      announcements: s.announcements.filter((a) => a.id !== id),
    }));
    sync("announcement.delete", { id }, snap);
  }, [sync]);

  /** Push due-reminder to residents with due > 0 (live mode; demo no-op). */
  const sendDueReminder = useCallback((buildingId?: string) => {
    sync("reminder.send", { buildingId: buildingId ?? null }, stateRef.current);
  }, [sync]);

  const addExpense: Store["addExpense"] = useCallback((e) => {
    const snap = stateRef.current;
    const expense: Expense = { ...e, id: uid() };
    setState((s) => ({ ...s, expenses: [expense, ...s.expenses] }));
    sync("expense.create", expense, snap);
  }, [sync]);

  const deleteExpense = useCallback((id: string) => {
    const snap = stateRef.current;
    setState((s) => ({ ...s, expenses: s.expenses.filter((e) => e.id !== id) }));
    sync("expense.delete", { id }, snap);
  }, [sync]);

  const updateProfile = useCallback((patch: Partial<BrokerProfile>) => {
    const snap = stateRef.current;
    setState((s) => ({ ...s, profile: { ...s.profile, ...patch } }));
    sync("profile.update", { patch }, snap);
  }, [sync]);

  const importState: Store["importState"] = useCallback((next) => {
    const arrays = ["buildings","floors","rooms","seats","tenants","bills","payments"] as const;
    if (!next || typeof next !== "object") return false;
    if (!arrays.every((k) => Array.isArray((next as State)[k]))) return false;
    const seed = seedState();
    setState(ensureJoinCodes({ ...seed, ...next, profile: { ...seed.profile, ...(next.profile ?? {}) } }));
    return true;
  }, []);

  const applyRentIncrease: Store["applyRentIncrease"] = useCallback((input) => {
    const snap = stateRef.current;
    let changed = 0;
    setState((s) => {
      const rooms = s.rooms.map((room) => {
        if (room.buildingId !== input.buildingId) return room;
        const rent = input.mode === "percent"
          ? Math.round(room.rent * (1 + input.value / 100))
          : room.rent + input.value;
        changed++;
        return { ...room, rent };
      });
      const seats = s.seats.map((seat) => {
        const oldRoom = s.rooms.find((r) => r.id === seat.roomId);
        if (!oldRoom || oldRoom.buildingId !== input.buildingId || seat.rentManual) return seat;
        const count = s.seats.filter((x) => x.roomId === oldRoom.id).length || 1;
        const rent = input.mode === "percent"
          ? Math.round(seat.rent * (1 + input.value / 100))
          : seat.rent + Math.round(input.value / count);
        return { ...seat, rent };
      });
      const note = `Rent increased ${input.mode === "percent" ? input.value + "%" : "by " + taka(input.value)} from ${monthLabel(input.effectiveMonth)}`;
      const buildings = s.buildings.map((b) =>
        b.id === input.buildingId ? { ...b, rentIncreaseNote: note } : b,
      );
      return { ...s, rooms, seats, buildings };
    });
    sync("rent.increase", {
      ...input,
      note: `Rent increased ${input.mode === "percent" ? input.value + "%" : "by " + taka(input.value)} from ${monthLabel(input.effectiveMonth)}`,
    }, snap);
    return changed;
  }, [sync]);

  const applyMeterReadings: Store["applyMeterReadings"] = useCallback((input) => {
    const s = state;
    const readings: MeterReading[] = Object.entries(input.unitsByRoom)
      .filter(([, units]) => units > 0)
      .map(([roomId, units]) => ({
        id: uid(), buildingId: input.buildingId, roomId, month: input.month,
        units, rate: input.rate, amount: Math.round(units * input.rate),
        date: new Date().toISOString().slice(0, 10),
      }));
    const byRoom = new Map(readings.map((r) => [r.roomId, r]));
    let updated = 0;
    const bills = s.bills.map((bill) => {
      if (bill.buildingId !== input.buildingId || bill.month !== input.month) return bill;
      const seat = s.seats.find((x) => x.id === bill.seatId);
      const reading = seat && byRoom.get(seat.roomId);
      if (!seat || !reading) return bill;
      const roomBills = s.bills.filter((b) => {
        if (b.month !== input.month || b.buildingId !== input.buildingId) return false;
        const bs = s.seats.find((x) => x.id === b.seatId);
        return bs?.roomId === seat.roomId;
      });
      updated++;
      return { ...bill, utility: meterShare(reading.units, reading.rate, roomBills.length) };
    });
    setState({
      ...s, bills,
      meterReadings: [
        ...s.meterReadings.filter((r) => !(r.buildingId === input.buildingId && r.month === input.month)),
        ...readings,
      ],
      buildings: s.buildings.map((b) => b.id === input.buildingId ? { ...b, utilityMode: "meter" as const, meterRate: input.rate } : b),
    });
    sync("meter.apply", { ...input, readings }, s);
    return updated;
  }, [state, sync]);

  const addRoommate: Store["addRoommate"] = useCallback((r) => {
    const snap = stateRef.current;
    const profile: RoommateProfile = { ...r, id: uid(), date: new Date().toISOString().slice(0, 10) };
    setState((s) => ({ ...s, roommates: [profile, ...s.roommates] }));
    syncAny("roommate.create", profile, snap);
    return profile;
  }, [syncAny]);

  const reportListing: Store["reportListing"] = useCallback((r) => {
    const snap = stateRef.current;
    const report: ListingReport = { ...r, id: uid(), status: "open", date: new Date().toISOString().slice(0, 10) };
    setState((s) => {
      if (s.reports.some((x) => x.feedItemId === r.feedItemId && x.status === "open" && x.reporterPhone && x.reporterPhone === r.reporterPhone)) return s;
      return { ...s, reports: [report, ...s.reports] };
    });
    syncAny("report.create", report, snap);
  }, [syncAny]);

  const resolveReport: Store["resolveReport"] = useCallback((reportId, action) => {
    const snap = stateRef.current;
    setState((s) => {
      const report = s.reports.find((r) => r.id === reportId);
      if (!report) return s;
      return {
        ...s,
        reports: s.reports.map((r) => r.id === reportId ? { ...r, status: action } : r),
        listings: action === "hidden" && report.listingId
          ? s.listings.map((l) => l.id === report.listingId ? { ...l, status: "hidden" as const } : l)
          : s.listings,
        hiddenFeedIds: action === "hidden" && !s.hiddenFeedIds.includes(report.feedItemId)
          ? [...s.hiddenFeedIds, report.feedItemId] : s.hiddenFeedIds,
      };
    });
    sync("report.resolve", { reportId, action }, snap);
  }, [sync]);

  const setListingVerified = useCallback((listingId: string, verified: boolean) => {
    const snap = stateRef.current;
    setState((s) => ({ ...s, listings: s.listings.map((l) => l.id === listingId ? { ...l, verified } : l) }));
    sync("listing.verified", { listingId, verified }, snap);
  }, [sync]);

  const createHold: Store["createHold"] = useCallback((h) => {
    const snap = stateRef.current;
    const now0 = new Date();
    const ok = !state.holds.some((x) => x.feedItemId === h.feedItemId && x.status === "active" && new Date(x.expiresAt) > now0);
    const hold: BookingHold = {
      ...h, id: uid(), status: "active",
      createdAt: now0.toISOString(),
      expiresAt: new Date(now0.getTime() + 48 * 3600 * 1000).toISOString(),
    };
    setState((s) => {
      const now = new Date();
      if (s.holds.some((x) => x.feedItemId === h.feedItemId && x.status === "active" && new Date(x.expiresAt) > now)) return s;
      return { ...s, holds: [hold, ...s.holds] };
    });
    if (ok) syncAny("hold.create", hold, snap);
    return ok;
  }, [state, syncAny]);

  const setHoldStatus = useCallback((holdId: string, status: HoldStatus) => {
    const snap = stateRef.current;
    setState((s) => ({ ...s, holds: s.holds.map((h) => h.id === holdId ? { ...h, status } : h) }));
    sync("hold.status", { holdId, status }, snap);
  }, [sync]);

  const dismissOnboarding = useCallback(() => {
    setState((s) => ({ ...s, onboardingDismissed: true }));
  }, []);

  const resetSample = useCallback(() => setState(seedState()), []);

  const value = useMemo<Store>(
    () => ({
      state,
      ready,
      mode,
      dbLive,
      addBuilding,
      updateBuilding,
      addRoomsBulk,
      updateSeatRent,
      addTenant,
      setTenantStatus,
      generateBills,
      recordPayment,
      setPaymentStatus,
      waiveLateFee,
      applyLateFees,
      addComplaint,
      resolveComplaint,
      addLead, setLeadStage, deleteLead, submitListing, moderateListing,
      addWaitlist, deleteWaitlist, addAnnouncement, deleteAnnouncement, sendDueReminder,
      addExpense, deleteExpense,
      resetSample,
      updateProfile,
      importState,
      applyMeterReadings, addRoommate, reportListing, resolveReport,
      setListingVerified, createHold, setHoldStatus, dismissOnboarding,
      applyRentIncrease,
      createInvite,
      submitInvite,
      submitBuildingJoin,
      approveInvite,
      rejectInvite,
      setBrokerStatus,
    }),
    [
      state, ready, mode, dbLive, addBuilding, updateBuilding, addRoomsBulk, updateSeatRent,
      addTenant, setTenantStatus, generateBills, recordPayment,
      setPaymentStatus, waiveLateFee, applyLateFees, addComplaint,
      resolveComplaint, addLead, setLeadStage, deleteLead, submitListing,
      moderateListing, addWaitlist, deleteWaitlist, addAnnouncement,
      deleteAnnouncement, sendDueReminder, addExpense, deleteExpense, resetSample,
      updateProfile, importState, applyMeterReadings, addRoommate,
      reportListing, resolveReport, setListingVerified, createHold,
      setHoldStatus, dismissOnboarding, applyRentIncrease,
      createInvite, submitInvite, submitBuildingJoin,
      approveInvite, rejectInvite, setBrokerStatus,
    ],
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      {toast && (
        <div role="alert" className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-md rounded-2xl bg-danger px-4 py-3 text-center text-sm font-semibold text-white shadow-pop">
          {toast}
        </div>
      )}
    </Ctx.Provider>
  );
}

export function useStore() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
