"use client";

import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Logo from "@/components/Logo";
import { Field, StatusPill, btnGhost, btnPrimary, inputCls } from "@/components/ui";
import { LangToggle, useLang } from "@/lib/i18n";
import { PushToggle } from "@/components/PushToggle";
import {
  billPaid,
  billStatus,
  billTotal,
  monthKey,
  monthLabel,
  normalizeJoinCode,
  seatLocation,
  taka,
  useStore,
} from "@/lib/store";

/**
 * Resident building page — reached by building code (e.g. FAISAL01).
 * No login: new residents pick floor -> room -> vacant seat and submit
 * their profile for manager approval; returning residents enter their
 * phone number to see their own bill.
 */
export default function BuildingPage({ params }: { params: Promise<{ code: string }> }) {
  const { code: rawCode } = use(params);
  const code = normalizeJoinCode(decodeURIComponent(rawCode));
  const { state: storeState, ready, submitBuildingJoin, addWaitlist } = useStore();
  // Live mode: building/seats come from the public API (any phone, no login);
  // demo mode uses the local store exactly as before.
  const [liveData, setLiveData] = useState<null | {
    building: (typeof storeState.buildings)[number];
    floors: typeof storeState.floors; rooms: typeof storeState.rooms;
    seats: typeof storeState.seats;
    announcements?: typeof storeState.announcements;
  }>(null);
  const [liveChecked, setLiveChecked] = useState(false);
  useEffect(() => {
    (async () => {
      try {
        const health = await fetch("/api/health").then((r) => r.json()).catch(() => null);
        if (health?.mode === "live") {
          const res = await fetch(`/api/public/building/${code}`);
          if (res.ok) setLiveData(await res.json());
        }
      } catch { /* demo fallback */ }
      setLiveChecked(true);
    })();
  }, [code]);
  const state = useMemo(
    () =>
      liveData
        ? { ...storeState, buildings: [liveData.building], floors: liveData.floors,
            rooms: liveData.rooms, seats: liveData.seats, tenants: [], bills: [] }
        : storeState,
    [liveData, storeState],
  );
  const { lang } = useLang();
  const bn = lang === "bn";

  const building = state.buildings.find(
    (b) => normalizeJoinCode(b.joinCode ?? "") === code,
  );
  const floors = useMemo(
    () =>
      state.floors
        .filter((f) => f.buildingId === building?.id)
        .sort((a, b) => a.number - b.number),
    [state.floors, building?.id],
  );

  const [mode, setMode] = useState<"new" | "returning">("new");
  const [floorId, setFloorId] = useState<string>("");
  const [seatId, setSeatId] = useState<string>("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    name: "", phone: "", fatherName: "", fatherPhone: "", bkash: "", facebook: "",
  });
  const [returnPhone, setReturnPhone] = useState("");
  const [liveBill, setLiveBill] = useState<null | {
    found: boolean; resident?: { name: string };
    seat?: { room: string; label: string; rent: number } | null;
    bill?: { month: string; total: number; due: number } | null;
    announcements?: typeof storeState.announcements;
  }>(null);
  const [trxAmount, setTrxAmount] = useState("");
  const [trxId, setTrxId] = useState("");
  const [trxMsg, setTrxMsg] = useState("");
  const [complaintText, setComplaintText] = useState("");
  const [complaintMsg, setComplaintMsg] = useState("");
  const submitTrx = async () => {
    setTrxMsg("");
    try {
      const res = await fetch("/api/public/trxid", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, phone: returnPhone, amount: Number(trxAmount), trxId: trxId.trim() }),
      });
      const d = await res.json().catch(() => ({}));
      if (d.result === "ok") {
        setTrxMsg(bn ? "✓ TrxID পাঠানো হয়েছে। ব্যবস্থাপক যাচাই করে approve করবেন।" : "✓ TrxID sent. The manager will verify and approve it.");
        setTrxId(""); setTrxAmount("");
      } else if (d.result === "duplicate-trx")
        setTrxMsg(bn ? "এই TrxID আগেই দেওয়া হয়েছে।" : "This TrxID was already submitted.");
      else if (d.result === "no-bill")
        setTrxMsg(bn ? "এই মাসের বিল এখনো তৈরি হয়নি।" : "This month's bill is not generated yet.");
      else setTrxMsg(d.error || (bn ? "পাঠানো যায়নি, আবার চেষ্টা করুন।" : "Could not send, please try again."));
    } catch { setTrxMsg(bn ? "নেটওয়ার্ক সমস্যা, আবার চেষ্টা করুন।" : "Network problem, please try again."); }
  };
  const submitComplaint = async () => {
    setComplaintMsg("");
    try {
      const res = await fetch("/api/public/complaint", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, phone: returnPhone, text: complaintText.trim() }),
      });
      const d = await res.json().catch(() => ({}));
      if (d.result === "ok") {
        setComplaintMsg(bn ? "✓ অভিযোগ পাঠানো হয়েছে।" : "✓ Complaint sent to the manager.");
        setComplaintText("");
      } else setComplaintMsg(d.error || (bn ? "পাঠানো যায়নি।" : "Could not send."));
    } catch { setComplaintMsg(bn ? "নেটওয়ার্ক সমস্যা।" : "Network problem."); }
  };
  useEffect(() => {
    if (!liveData || returnPhone.replace(/\D/g, "").length < 11) { setLiveBill(null); return; }
    const t = window.setTimeout(() => {
      fetch("/api/public/bill-lookup", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, phone: returnPhone }),
      }).then((r) => r.json()).then(setLiveBill).catch(() => setLiveBill(null));
    }, 400);
    return () => window.clearTimeout(t);
  }, [liveData, returnPhone, code]);
  const [waitDone, setWaitDone] = useState(false);

  const activeFloor = floorId || floors[0]?.id || "";
  const rooms = state.rooms
    .filter((r) => r.buildingId === building?.id && r.floorId === activeFloor)
    .sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true }));
  const vacantCount = building
    ? state.seats.filter((s) => {
        const room = state.rooms.find((r) => r.id === s.roomId);
        return room?.buildingId === building.id && !s.tenantId;
      }).length
    : 0;
  const selectedSeat = state.seats.find((s) => s.id === seatId);
  const selectedRoom = selectedSeat && state.rooms.find((r) => r.id === selectedSeat.roomId);
  const seatsInRoom = selectedRoom
    ? state.seats.filter((s) => s.roomId === selectedRoom.id).length
    : 0;

  const returningTenant = useMemo(() => {
    const phone = returnPhone.replace(/\D/g, "");
    if (phone.length < 11 || !building) return undefined;
    return state.tenants.find((t) => {
      if (t.status === "left" || t.phone.replace(/\D/g, "") !== phone) return false;
      const seat = state.seats.find((s) => s.id === t.seatId);
      const room = seat && state.rooms.find((r) => r.id === seat.roomId);
      return room?.buildingId === building.id;
    });
  }, [returnPhone, state, building]);
  const returningBill = returningTenant
    ? state.bills.find((b) => b.tenantId === returningTenant.id && b.month === monthKey())
    : undefined;

  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = () => {
    if (!seatId) {
      setError(bn ? "আগে একটা খালি সিট বেছে নিন" : "Please choose a vacant seat first");
      return;
    }
    if (!form.name.trim() || !form.phone.trim() || !form.fatherName.trim() || !form.fatherPhone.trim()) {
      setError(bn ? "তারকা দেওয়া ঘরগুলো পূরণ করুন" : "Please fill the required fields");
      return;
    }
    setBusy(true);
    if (liveData) {
      fetch(`/api/public/building/${code}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          seatId,
          submission: {
            name: form.name.trim(), phone: form.phone.trim(),
            fatherName: form.fatherName.trim(), fatherPhone: form.fatherPhone.trim(),
            bkash: form.bkash.trim() || undefined,
            facebook: form.facebook.trim() || undefined,
          },
        }),
      }).then(async (res) => {
        const d = await res.json().catch(() => ({}));
        setBusy(false);
        if (d.result === "ok") setDone(true);
        else if (d.result === "seat-taken")
          setError(bn ? "দুঃখিত, এই সিটটা এর মধ্যেই নেওয়া হয়ে গেছে। অন্য সিট বেছে নিন।" : "Sorry, this seat was just taken. Please choose another seat.");
        else if (d.result === "duplicate-phone")
          setError(bn ? "এই নম্বর দিয়ে আগেই তথ্য দেওয়া আছে। উপরে 'আমি আগেই থাকি' থেকে আপনার বিল দেখুন।" : "This phone number is already registered. Use “I already live here” above to see your bill.");
        else setError(d.error || (bn ? "কোডটা ঠিক নেই" : "This building code is not valid"));
      }).catch(() => { setBusy(false); setError(bn ? "নেটওয়ার্ক সমস্যা, আবার চেষ্টা করুন" : "Network problem, please try again"); });
      return;
    }
    window.setTimeout(() => {
      const result = submitBuildingJoin({
        buildingCode: code,
        seatId,
        submission: {
          name: form.name.trim(), phone: form.phone.trim(),
          fatherName: form.fatherName.trim(), fatherPhone: form.fatherPhone.trim(),
          bkash: form.bkash.trim() || undefined,
          facebook: form.facebook.trim() || undefined,
        },
      });
      setBusy(false);
      if (result === "ok") setDone(true);
      else if (result === "seat-taken")
        setError(bn ? "দুঃখিত, এই সিটটা এর মধ্যেই নেওয়া হয়ে গেছে। অন্য সিট বেছে নিন।" : "Sorry, this seat was just taken. Please choose another seat.");
      else if (result === "duplicate-phone")
        setError(bn ? "এই নম্বর দিয়ে আগেই তথ্য দেওয়া আছে। উপরে 'আমি আগেই থাকি' থেকে আপনার বিল দেখুন।" : "This phone number is already registered. Use “I already live here” above to see your bill.");
      else setError(bn ? "কোডটা ঠিক নেই" : "This building code is not valid");
    }, 500);
  };

  const joinWaitlist = () => {
    if (!form.name.trim() || !form.phone.trim()) {
      setError(bn ? "নাম আর মোবাইল নম্বর দিন" : "Please give your name and phone number");
      return;
    }
    addWaitlist({
      name: form.name.trim(), phone: form.phone.trim(),
      area: building?.area ?? "", budget: 3000, type: "seat",
      gender: building?.gender ?? "any",
    });
    setWaitDone(true);
  };

  const tabCls = (on: boolean) =>
    `relative z-10 flex-1 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors duration-300 ${on ? "text-white" : "text-muted hover:text-pine"}`;

  return (
    <main id="main" className="min-h-screen text-ink">
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between px-5 py-5">
        <Link href="/"><Logo markClassName="h-10 w-10" /></Link>
        <LangToggle />
      </header>

      <section className="mx-auto w-full max-w-3xl px-5 pb-16">
        {!ready || !liveChecked ? (
          <div className="vk-card space-y-4 p-6" aria-busy="true">
            <div className="vk-skeleton h-8 w-2/3" />
            <div className="vk-skeleton h-4 w-1/2" />
            <div className="vk-skeleton h-40 w-full" />
          </div>
        ) : !building ? (
          <div className="vk-card p-8 text-center">
            <h1 className="vk-h-section text-3xl">
              {bn ? "বিল্ডিং পাওয়া যায়নি" : "Building not found"}
            </h1>
            <p className="mx-auto mt-3 max-w-md leading-relaxed text-muted">
              {bn
                ? `“${code}” কোডে কোনো বিল্ডিং নেই। ব্যবস্থাপকের দেওয়া কোডটা আবার দেখে লিখুন।`
                : `No building matches the code “${code}”. Please check the code your manager gave you.`}
            </p>
            <Link href="/" className={`${btnPrimary} mt-6 inline-block`}>
              {bn ? "আবার কোড লিখুন" : "Enter code again"}
            </Link>
          </div>
        ) : done ? (
          <div className="vk-card p-8 text-center">
            <p className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-mist text-2xl text-jade">✓</p>
            <h1 className="mt-5 vk-h-section text-3xl">
              {bn ? "তথ্য পাঠানো হয়েছে" : "Your details are sent"}
            </h1>
            <p className="mx-auto mt-2 max-w-md leading-relaxed text-muted">
              {bn
                ? "ব্যবস্থাপক দেখে অনুমোদন দিলেই আপনার সিট ঠিক হয়ে যাবে। পরে এই কোড আর আপনার মোবাইল নম্বর দিয়েই বিল দেখতে পারবেন — লগইন লাগবে না।"
                : "Once the manager approves, your seat is confirmed. Later, this same code plus your phone number shows your bill — no login needed."}
            </p>
          </div>
        ) : (
          <div className="vk-card overflow-hidden">
            <div className="bg-pine px-6 py-6 text-white sm:px-8">
              <p className="vk-eyebrow text-mint">{code}</p>
              <h1 className="mt-1.5 font-display text-3xl font-semibold sm:text-4xl">{building.name}</h1>
              <p className="mt-1 text-sm text-white/70">
                {building.area} · {vacantCount} {bn ? "টা সিট খালি আছে" : "vacant seats"}
              </p>
            </div>

            <div className="p-6 sm:p-8">
              {/* Sliding mode tabs */}
              <div className="relative flex rounded-full border border-line bg-ground p-1">
                <span
                  aria-hidden
                  className="absolute inset-y-1 w-[calc(50%-4px)] rounded-full bg-pine transition-transform duration-300 ease-out"
                  style={{ transform: mode === "returning" ? "translateX(calc(100% + 4px))" : "translateX(4px)" }}
                />
                <button type="button" className={tabCls(mode === "new")} onClick={() => setMode("new")}>
                  {bn ? "আমি নতুন উঠবো" : "I am new here"}
                </button>
                <button type="button" className={tabCls(mode === "returning")} onClick={() => setMode("returning")}>
                  {bn ? "আমি আগেই থাকি" : "I already live here"}
                </button>
              </div>

              {mode === "returning" ? (
                <div className="mt-6">
                  <Field label={bn ? "আপনার মোবাইল নম্বর" : "Your mobile number"}>
                    <input
                      className={inputCls} value={returnPhone}
                      onChange={(e) => setReturnPhone(e.target.value)}
                      placeholder="017…" inputMode="tel" autoComplete="tel"
                    />
                  </Field>
                  {returnPhone.replace(/\D/g, "").length >= 11 && (returningTenant || liveBill?.found) && (
                    <div className="mt-5 vk-panel border border-line p-5">
                      <PushToggle who="resident" code={code} phone={returnPhone} />
                    </div>
                  )}
                  {returnPhone.replace(/\D/g, "").length >= 11 && !returningTenant && !liveBill?.found && (
                    <p className="mt-4 rounded-2xl bg-warnwash px-4 py-3 text-sm font-medium text-warnink">
                      {bn
                        ? "এই নম্বরে এই বিল্ডিংয়ে কোনো বাসিন্দা পাওয়া যায়নি। নম্বরটা দেখে আবার লিখুন, অথবা নতুন হিসেবে তথ্য দিন।"
                        : "No resident with this number in this building. Check the number, or join as a new resident."}
                    </p>
                  )}
                  {liveBill?.found && (
                    <div className="mt-5 vk-panel border border-line p-5">
                      <p className="vk-h-sub">{liveBill.resident?.name}</p>
                      <p className="mt-0.5 text-sm text-muted">
                        {building.name}{liveBill.seat ? ` · ${bn ? "রুম" : "Room"} ${liveBill.seat.room} · ${bn ? "সিট" : "Seat"} ${liveBill.seat.label}` : ""}
                      </p>
                      {liveBill.bill ? (
                        <p className="mt-4 text-lg font-bold text-pine">
                          {taka(liveBill.bill.due)}{" "}
                          <span className="text-sm font-medium text-muted">
                            {bn ? "বাকি" : "due"} · {bn ? "মোট" : "total"} {taka(liveBill.bill.total)} · {monthLabel(liveBill.bill.month)}
                          </span>
                        </p>
                      ) : (
                        <p className="mt-3 text-sm text-muted">
                          {bn ? "এই মাসের বিল এখনো তৈরি হয়নি।" : "This month's bill is not generated yet."}
                        </p>
                      )}
                      {(liveBill.announcements ?? []).length > 0 && (
                        <div className="mt-4 space-y-2">
                          {(liveBill.announcements ?? []).slice(0, 3).map((a) => (
                            <p key={a.id} className="rounded-2xl bg-mist px-4 py-3 text-sm text-pine">
                              <strong>{a.title}</strong> — {a.body}
                            </p>
                          ))}
                        </div>
                      )}
                      <div className="mt-5 border-t border-line pt-4">
                        <p className="text-sm font-semibold text-pine">
                          {bn ? "bKash-এ ভাড়া পাঠিয়ে TrxID দিন" : "Paid by bKash? Submit your TrxID"}
                        </p>
                        <div className="mt-3 grid gap-3 sm:grid-cols-2">
                          <Field label={bn ? "টাকার পরিমাণ" : "Amount (taka)"}>
                            <input className={inputCls} inputMode="numeric" value={trxAmount}
                              onChange={(e) => setTrxAmount(e.target.value.replace(/\D/g, ""))} placeholder="3000" />
                          </Field>
                          <Field label="TrxID">
                            <input className={inputCls} value={trxId}
                              onChange={(e) => setTrxId(e.target.value)} placeholder="9HX…" />
                          </Field>
                        </div>
                        {trxMsg && <p role="status" className="mt-3 text-sm font-semibold text-jade">{trxMsg}</p>}
                        <button type="button" className={`${btnPrimary} mt-3 w-full py-3`}
                          disabled={!trxAmount || !trxId.trim()} onClick={submitTrx}>
                          {bn ? "TrxID পাঠান" : "Submit TrxID"}
                        </button>
                      </div>
                      <div className="mt-5 border-t border-line pt-4">
                        <Field label={bn ? "সমস্যা জানান (পানি, বিদ্যুৎ, মেরামত…)" : "Report a problem (water, electricity, repair…)"}>
                          <textarea className={`${inputCls} min-h-20`} value={complaintText}
                            onChange={(e) => setComplaintText(e.target.value)} />
                        </Field>
                        {complaintMsg && <p role="status" className="mt-3 text-sm font-semibold text-jade">{complaintMsg}</p>}
                        <button type="button" className={`${btnGhost} mt-3 w-full py-3`}
                          disabled={!complaintText.trim()} onClick={submitComplaint}>
                          {bn ? "ব্যবস্থাপককে জানান" : "Send to manager"}
                        </button>
                      </div>
                    </div>
                  )}
                  {returningTenant && (
                    <div className="mt-5 vk-panel border border-line p-5">
                      <p className="vk-h-sub">{returningTenant.name}</p>
                      <p className="mt-0.5 text-sm text-muted">{seatLocation(state, returningTenant.seatId)}</p>
                      {returningBill ? (
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="text-xs text-muted">{monthLabel(returningBill.month)}</p>
                            <p className="text-lg font-bold text-pine">
                              {taka(Math.max(billTotal(returningBill) - billPaid(state, returningBill.id), 0))}{" "}
                              <span className="text-sm font-medium text-muted">
                                {bn ? "বাকি" : "due"} · {bn ? "মোট" : "total"} {taka(billTotal(returningBill))}
                              </span>
                            </p>
                          </div>
                          <StatusPill status={billStatus(state, returningBill)} />
                        </div>
                      ) : (
                        <p className="mt-3 text-sm text-muted">
                          {bn ? "এই মাসের বিল এখনো তৈরি হয়নি।" : "This month's bill is not generated yet."}
                        </p>
                      )}
                      <Link href="/tenant" className={`${btnPrimary} mt-5 inline-block`}>
                        {bn ? "আমার পুরো বিল দেখুন" : "See my full bill"} →
                      </Link>
                    </div>
                  )}
                </div>
              ) : vacantCount === 0 ? (
                <div className="mt-6">
                  <p className="rounded-2xl bg-warnwash px-4 py-3 text-sm font-medium text-warnink">
                    {bn
                      ? "এই বিল্ডিংয়ে এখন কোনো সিট খালি নেই। নাম-নম্বর দিয়ে রাখুন, সিট খালি হলেই ব্যবস্থাপক জানাতে পারবেন।"
                      : "No vacant seat in this building right now. Leave your name and number — the manager can reach you when a seat opens."}
                  </p>
                  {waitDone ? (
                    <p className="mt-4 font-semibold text-jade">✓ {bn ? "তালিকায় নাম উঠেছে" : "You are on the waitlist"}</p>
                  ) : (
                    <>
                      <div className="mt-4 grid gap-4 sm:grid-cols-2">
                        <Field label={`${bn ? "পুরো নাম" : "Full name"} *`}>
                          <input className={inputCls} value={form.name} onChange={(e) => set("name")(e.target.value)} />
                        </Field>
                        <Field label={`${bn ? "মোবাইল / WhatsApp" : "Mobile / WhatsApp"} *`}>
                          <input className={inputCls} value={form.phone} onChange={(e) => set("phone")(e.target.value)} placeholder="017…" inputMode="tel" />
                        </Field>
                      </div>
                      {error && <p role="alert" className="mt-3 text-sm font-semibold text-dangerink">{error}</p>}
                      <button type="button" className={`${btnPrimary} mt-5 w-full py-3.5`} onClick={joinWaitlist}>
                        {bn ? "অপেক্ষা তালিকায় নাম দিন" : "Join the waitlist"}
                      </button>
                    </>
                  )}
                </div>
              ) : (
                <>
                  {/* Floor picker */}
                  <p className="mt-6 vk-eyebrow text-muted">
                    {bn ? "১ · তলা বেছে নিন" : "1 · Choose your floor"}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {floors.map((f) => (
                      <button
                        key={f.id} type="button"
                        onClick={() => { setFloorId(f.id); setSeatId(""); }}
                        className={`rounded-full px-4 py-2 text-sm font-semibold transition-all duration-300 active:scale-95 ${
                          activeFloor === f.id
                            ? "bg-pine text-white shadow-card"
                            : "border border-line bg-white text-muted hover:border-jade hover:text-pine"
                        }`}
                      >
                        {bn ? `তলা ${f.number}` : `Floor ${f.number}`}
                      </button>
                    ))}
                  </div>

                  {/* Room + seat picker */}
                  <p className="mt-6 vk-eyebrow text-muted">
                    {bn ? "২ · রুম ও খালি সিট বেছে নিন" : "2 · Choose room and vacant seat"}
                  </p>
                  <div className="mt-2.5 space-y-2.5">
                    {rooms.map((room) => {
                      const roomSeats = state.seats.filter((s) => s.roomId === room.id);
                      return (
                        <div key={room.id} className="vk-card px-4 py-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="mr-1 font-semibold text-pine">
                              {bn ? "রুম" : "Room"} {room.number}
                              {room.flat ? <span className="text-muted"> · {room.flat}</span> : null}
                            </span>
                            <span className="rounded-full bg-ground px-2.5 py-0.5 text-xs font-semibold text-muted">
                              {room.mode === "whole"
                                ? bn ? "পুরো রুম" : "Whole room"
                                : roomSeats.length === 1
                                  ? bn ? "সিঙ্গেল সিট" : "Single seat"
                                  : bn ? `${roomSeats.length} সিটের রুম` : `${roomSeats.length}-seat room`}
                            </span>
                            <span className="flex-1" />
                            {roomSeats.map((seat) => {
                              const taken = !!seat.tenantId;
                              const selected = seatId === seat.id;
                              return (
                                <button
                                  key={seat.id} type="button" disabled={taken}
                                  onClick={() => setSeatId(seat.id)}
                                  className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition-all duration-200 active:scale-95 ${
                                    taken
                                      ? "cursor-not-allowed bg-ground text-muted/50 line-through"
                                      : selected
                                        ? "bg-jade text-white shadow-card"
                                        : "border border-jade/40 bg-mist/50 text-pine hover:border-jade"
                                  }`}
                                >
                                  {room.mode === "whole" ? (bn ? "পুরো রুম" : "Whole") : `${bn ? "সিট" : "Seat"} ${seat.label}`}
                                  {" · "}{taka(seat.rent)}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {selectedSeat && selectedRoom && (
                    <p className="mt-4 vk-panel-mist px-4 py-3 text-sm font-semibold text-pine">
                      {seatLocation(state, selectedSeat.id)} · {taka(selectedSeat.rent)}
                      {building.utilityMode === "separate" && ` + ${bn ? "ইউটিলিটি" : "utility"} ${taka(building.utilityAmount)}`}
                      {building.advanceMonths > 0 &&
                        ` · ${bn ? "অগ্রিম" : "advance"} ${building.advanceMonths} ${bn ? "মাস" : "month(s)"}`}
                      {selectedRoom.mode === "seat" && seatsInRoom > 1 &&
                        ` · ${bn ? "ডাবল/শেয়ার রুম" : "shared room"}`}
                    </p>
                  )}

                  {/* Profile */}
                  <p className="mt-6 vk-eyebrow text-muted">
                    {bn ? "৩ · আপনার তথ্য দিন" : "3 · Your information"}
                  </p>
                  <div className="mt-3 grid gap-4 sm:grid-cols-2">
                    <Field label={`${bn ? "পুরো নাম" : "Full name"} *`}>
                      <input className={inputCls} value={form.name} onChange={(e) => set("name")(e.target.value)} autoComplete="name" />
                    </Field>
                    <Field label={`${bn ? "মোবাইল / WhatsApp" : "Mobile / WhatsApp"} *`}>
                      <input className={inputCls} value={form.phone} onChange={(e) => set("phone")(e.target.value)} placeholder="017…" inputMode="tel" autoComplete="tel" />
                    </Field>
                    <Field label={`${bn ? "বাবার নাম" : "Father's name"} *`}>
                      <input className={inputCls} value={form.fatherName} onChange={(e) => set("fatherName")(e.target.value)} />
                    </Field>
                    <Field label={`${bn ? "বাবার মোবাইল" : "Father's mobile"} *`}>
                      <input className={inputCls} value={form.fatherPhone} onChange={(e) => set("fatherPhone")(e.target.value)} placeholder="018…" inputMode="tel" />
                    </Field>
                    <Field label={bn ? "বিকাশ নম্বর (ঐচ্ছিক)" : "bKash number (optional)"}>
                      <input className={inputCls} value={form.bkash} onChange={(e) => set("bkash")(e.target.value)} placeholder="017…" inputMode="tel" />
                    </Field>
                    <Field label={bn ? "Facebook আইডি (ঐচ্ছিক)" : "Facebook ID (optional)"}>
                      <input className={inputCls} value={form.facebook} onChange={(e) => set("facebook")(e.target.value)} />
                    </Field>
                  </div>

                  {error && (
                    <p role="alert" className="mt-4 rounded-xl bg-dangerwash px-4 py-3 text-sm font-medium text-dangerink">{error}</p>
                  )}
                  <button
                    type="button" onClick={submit} disabled={busy}
                    className="vk-btn relative mt-6 w-full overflow-hidden bg-pine py-3.5 text-sm font-semibold text-white"
                  >
                    <span aria-hidden className="absolute inset-y-0 left-0 bg-jade transition-all duration-500" style={{ width: busy ? "100%" : "0%" }} />
                    <span className="relative">
                      {busy ? (bn ? "পাঠানো হচ্ছে…" : "Sending…") : bn ? "তথ্য পাঠান" : "Submit my information"}
                    </span>
                  </button>
                  <p className="mt-3 text-center text-xs text-muted">
                    {bn
                      ? "ব্যবস্থাপক অনুমোদন দিলেই সিট আপনার। পাসওয়ার্ড লাগবে না কখনোই।"
                      : "The manager approves and the seat is yours. You will never need a password."}
                  </p>
                </>
              )}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
