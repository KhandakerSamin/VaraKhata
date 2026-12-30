"use client";

import { useLang } from "@/lib/i18n";
import RentIncreaseModal from "@/components/RentIncrease";
import { useState } from "react";
import {
  Field,
  Modal,
  btnGhost,
  btnPrimary,
  inputCls,
} from "@/components/ui";
import {
  normalizeJoinCode,
  taka,
  useStore,
  type Building,
  type RoomMode,
  type UtilityMode,
} from "@/lib/store";

function AddBuildingModal({ onClose }: { onClose: () => void }) {
  const { t } = useLang();
  const { addBuilding } = useStore();
  const [name, setName] = useState("");
  const [area, setArea] = useState("");
  const [advance, setAdvance] = useState(1);
  const [utilityMode, setUtilityMode] = useState<UtilityMode>("separate");
  const [utilityAmount, setUtilityAmount] = useState(250);
  const [meterRate, setMeterRate] = useState(12);
  const [deadlineDay, setDeadlineDay] = useState(12);
  const [lateFee, setLateFee] = useState(100);
  const [bkash, setBkash] = useState("");

  return (
    <Modal title={t("addBuilding")} onClose={onClose}>
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("buildingName")}>
            <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="Haji Villa" />
          </Field>
          <Field label={t("areaReq")}>
            <input className={inputCls} value={area} onChange={(e) => setArea(e.target.value)} placeholder="Dattapara" />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={t("advanceMonths")}>
            <select className={inputCls} value={advance} onChange={(e) => setAdvance(Number(e.target.value))}>
              <option value={0}>{t("noAdvance")}</option>
              <option value={1}>{t("oneMonth")}</option>
              <option value={2}>{t("twoMonths")}</option>
            </select>
          </Field>
          <Field label={t("deadlineDay")}>
            <input className={inputCls} type="number" min={1} max={28} value={deadlineDay} onChange={(e) => setDeadlineDay(Number(e.target.value))} />
          </Field>
          <Field label={t("lateFeeOff")}>
            <input className={inputCls} type="number" min={0} value={lateFee} onChange={(e) => setLateFee(Number(e.target.value))} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("utilityBill")}>
            <select className={inputCls} value={utilityMode} onChange={(e) => setUtilityMode(e.target.value as UtilityMode)}>
              <option value="separate">{t("utilitySeparate")}</option>
              <option value="included">{t("utilityIncluded")}</option>
              <option value="meter">{t("utilityMeter")}</option>
            </select>
          </Field>
          {utilityMode === "separate" && (
            <Field label={t("utilityPerSeat")}>
              <input className={inputCls} type="number" min={0} value={utilityAmount} onChange={(e) => setUtilityAmount(Number(e.target.value))} />
            </Field>
          )}
          {utilityMode === "meter" && (
            <Field label={t("ratePerUnit")}>
              <input className={inputCls} type="number" min={0} step="0.01" value={meterRate} onChange={(e) => setMeterRate(Number(e.target.value))} />
            </Field>
          )}
        </div>
        {utilityMode === "meter" && (
          <p className="rounded-2xl bg-stone p-4 text-sm text-muted">{t("meterNote")}</p>
        )}
        <Field label={t("yourBkashPay")}>
          <input className={inputCls} value={bkash} onChange={(e) => setBkash(e.target.value)} placeholder="01712-345678" />
        </Field>
      </div>
      <div className="mt-6 flex gap-3">
        <button
          type="button"
          disabled={!name.trim() || !area.trim()}
          className={`${btnPrimary} flex-1`}
          onClick={() => {
            addBuilding({
              name: name.trim(),
              area: area.trim(),
              advanceMonths: advance,
              utilityMode,
              utilityAmount: utilityMode === "meter" ? 0 : utilityAmount,
              meterRate: utilityMode === "meter" ? meterRate : undefined,
              deadlineDay,
              lateFee,
              bkashNumber: bkash.trim() || undefined,
            });
            onClose();
          }}
        >
          Add building
        </button>
        <button type="button" className={btnGhost} onClick={onClose}>{t("cancel")}</button>
      </div>
    </Modal>
  );
}

function AddRoomsModal({
  building,
  onClose,
}: {
  building: Building;
  onClose: () => void;
}) {
  const { t } = useLang();
  const { addRoomsBulk } = useStore();
  const [floor, setFloor] = useState(1);
  const [flat, setFlat] = useState("");
  const [from, setFrom] = useState(101);
  const [to, setTo] = useState(110);
  const [rent, setRent] = useState(6000);
  const [mode, setMode] = useState<RoomMode>("seat");
  const [seats, setSeats] = useState(2);
  const [msg, setMsg] = useState("");

  const count = Math.max(0, to - from + 1);

  return (
    <Modal title={`Add rooms — ${building.name}`} onClose={onClose}>
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={t("floor")}>
            <input className={inputCls} type="number" min={0} value={floor} onChange={(e) => setFloor(Number(e.target.value))} />
          </Field>
          <Field label={t("flatOptional")}>
            <input className={inputCls} value={flat} onChange={(e) => setFlat(e.target.value)} placeholder="Flat A" />
          </Field>
          <Field label={t("rentingStyle")}>
            <select className={inputCls} value={mode} onChange={(e) => setMode(e.target.value as RoomMode)}>
              <option value="seat">{t("seatWise")}</option>
              <option value="whole">{t("wholeRoom")}</option>
            </select>
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={t("roomFrom")}>
            <input className={inputCls} type="number" value={from} onChange={(e) => setFrom(Number(e.target.value))} />
          </Field>
          <Field label={t("roomTo")}>
            <input className={inputCls} type="number" value={to} onChange={(e) => setTo(Number(e.target.value))} />
          </Field>
          <Field label={t("roomRent")}>
            <input className={inputCls} type="number" min={0} value={rent} onChange={(e) => setRent(Number(e.target.value))} />
          </Field>
        </div>
        {mode === "seat" && (
          <Field label={t("seatsPerRoom")}>
            <input className={inputCls} type="number" min={1} max={8} value={seats} onChange={(e) => setSeats(Number(e.target.value))} />
          </Field>
        )}
        <p className="rounded-2xl bg-stone p-4 text-sm text-muted">
          {count} {t("roomsWillCreate")}
          {mode === "seat"
            ? `, ${seats} ${t("seatsEachAt")} ${taka(Math.round(rent / Math.max(seats, 1)))} ${t("perSeatEditable")}`
            : ` ${taka(rent)} ${t("perRoom")}`}{" "}
          {t("existingSkipped")}
        </p>
        {msg && <p className="text-sm font-semibold text-jade">{msg}</p>}
      </div>
      <div className="mt-6 flex gap-3">
        <button
          type="button"
          disabled={count === 0 || count > 100}
          className={`${btnPrimary} flex-1`}
          onClick={() => {
            const created = addRoomsBulk({
              buildingId: building.id,
              floorNumber: floor,
              flat: flat.trim() || undefined,
              from,
              to,
              rent,
              mode,
              seatsPerRoom: seats,
            });
            setMsg(
              created > 0
                ? `${created} ${t("roomsAddedMore")}`
                : t("roomsExist"),
            );
          }}
        >
          Create rooms
        </button>
        <button type="button" className={btnGhost} onClick={onClose}>{t("done")}</button>
      </div>
    </Modal>
  );
}

function SettingsModal({
  building,
  onClose,
}: {
  building: Building;
  onClose: () => void;
}) {
  const { t, lang } = useLang();
  const bn = lang === "bn";
  const { state, updateBuilding } = useStore();
  const [joinCode, setJoinCode] = useState(building.joinCode ?? "");
  const [codeError, setCodeError] = useState("");
  const [deadlineDay, setDeadlineDay] = useState(building.deadlineDay);
  const [lateFee, setLateFee] = useState(building.lateFee);
  const [advance, setAdvance] = useState(building.advanceMonths);
  const [utilityMode, setUtilityMode] = useState<UtilityMode>(building.utilityMode);
  const [utilityAmount, setUtilityAmount] = useState(building.utilityAmount);
  const [meterRate, setMeterRate] = useState(building.meterRate ?? 12);
  const [listingsVerified, setListingsVerified] = useState(!!building.listingsVerified);
  const [bkash, setBkash] = useState(building.bkashNumber ?? "");

  return (
    <Modal title={`${building.name} settings`} onClose={onClose}>
      <div className="space-y-4">
        <Field label={bn ? "বাসিন্দাদের বিল্ডিং কোড" : "Resident building code"}>
          <input className={`${inputCls} font-bold uppercase tracking-[0.2em]`} value={joinCode} onChange={(e) => { setJoinCode(e.target.value.toUpperCase()); setCodeError(""); }} placeholder="FAISAL01" />
        </Field>
        <p className="-mt-2 text-xs leading-relaxed text-muted">
          {bn ? "বাসিন্দারা varakhata.vercel.app-এ গিয়ে এই কোড লিখলেই এই বিল্ডিংয়ে ঢুকতে পারবেন। লগইন লাগবে না।" : "Residents type this code at varakhata.vercel.app to enter this building. No login needed."}
        </p>
        {codeError && <p role="alert" className="rounded-xl bg-[#FBE9E7] px-3.5 py-2.5 text-sm font-medium text-[#93302A]">{codeError}</p>}
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={t("deadlineDay")}>
            <input className={inputCls} type="number" min={1} max={28} value={deadlineDay} onChange={(e) => setDeadlineDay(Number(e.target.value))} />
          </Field>
          <Field label={t("lateFeeOff")}>
            <input className={inputCls} type="number" min={0} value={lateFee} onChange={(e) => setLateFee(Number(e.target.value))} />
          </Field>
          <Field label={t("advanceMonths")}>
            <select className={inputCls} value={advance} onChange={(e) => setAdvance(Number(e.target.value))}>
              <option value={0}>{t("noAdvance")}</option>
              <option value={1}>{t("oneMonth")}</option>
              <option value={2}>{t("twoMonths")}</option>
            </select>
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("utilityBill")}>
            <select className={inputCls} value={utilityMode} onChange={(e) => setUtilityMode(e.target.value as UtilityMode)}>
              <option value="separate">{t("utilitySeparate")}</option>
              <option value="included">{t("utilityIncluded")}</option>
              <option value="meter">{t("utilityMeter")}</option>
            </select>
          </Field>
          {utilityMode === "separate" && (
            <Field label={t("utilityPerSeat")}>
              <input className={inputCls} type="number" min={0} value={utilityAmount} onChange={(e) => setUtilityAmount(Number(e.target.value))} />
            </Field>
          )}
          {utilityMode === "meter" && (
            <Field label={t("ratePerUnit")}>
              <input className={inputCls} type="number" min={0} step="0.01" value={meterRate} onChange={(e) => setMeterRate(Number(e.target.value))} />
            </Field>
          )}
        </div>
        {utilityMode === "meter" && (
          <p className="rounded-2xl bg-stone p-4 text-sm text-muted">{t("meterNote")}</p>
        )}
        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-stone p-4">
          <input
            type="checkbox"
            checked={listingsVerified}
            onChange={(e) => setListingsVerified(e.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 accent-[#0B7558]"
          />
          <span>
            <span className="block text-sm font-semibold text-pine">{t("verifiedToggle")}</span>
            <span className="mt-0.5 block text-sm text-muted">{t("verifiedNote")}</span>
          </span>
        </label>
        <Field label={t("yourBkash")}>
          <input className={inputCls} value={bkash} onChange={(e) => setBkash(e.target.value)} />
        </Field>
      </div>
      <div className="mt-6 flex gap-3">
        <button
          type="button"
          className={`${btnPrimary} flex-1`}
          onClick={() => {
            const clean = normalizeJoinCode(joinCode);
            if (!clean) { setCodeError(bn ? "কোড খালি রাখা যাবে না" : "Building code cannot be empty"); return; }
            if (state.buildings.some((b) => b.id !== building.id && normalizeJoinCode(b.joinCode ?? "") === clean)) {
              setCodeError(bn ? "এই কোড অন্য বিল্ডিংয়ে ব্যবহার হচ্ছে" : "This code is already used by another building"); return;
            }
            updateBuilding(building.id, {
              joinCode: clean,
              deadlineDay,
              lateFee,
              advanceMonths: advance,
              utilityMode,
              utilityAmount: utilityMode === "meter" ? 0 : utilityAmount,
              meterRate: utilityMode === "meter" ? meterRate : building.meterRate,
              listingsVerified,
              bkashNumber: bkash.trim() || undefined,
            });
            onClose();
          }}
        >
          Save settings
        </button>
        <button type="button" className={btnGhost} onClick={onClose}>{t("cancel")}</button>
      </div>
    </Modal>
  );
}

export default function BuildingsPage() {
  const { t, lang } = useLang();
  const bn = lang === "bn";
  const [copied, setCopied] = useState("");
  const { state, updateSeatRent } = useStore();
  const [addBuilding, setAddBuilding] = useState(false);
  const [roomsFor, setRoomsFor] = useState<Building | null>(null);
  const [settingsFor, setSettingsFor] = useState<Building | null>(null);
  const [increaseFor, setIncreaseFor] = useState<Building | null>(null);
  const [editingSeat, setEditingSeat] = useState<string | null>(null);
  const [seatRent, setSeatRent] = useState("");

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-jade">
            {t("buildings")}
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-[-0.02em] text-pine">
            {t("yourBuildings")}
          </h1>
          <p className="mt-2 text-muted">
            {t("buildingsNote")}
          </p>
        </div>
        <button type="button" className={btnPrimary} onClick={() => setAddBuilding(true)}>
          + {t("addBuilding")}
        </button>
      </div>

      {state.buildings.map((building) => {
        const floors = state.floors
          .filter((f) => f.buildingId === building.id)
          .sort((a, b) => a.number - b.number);
        const buildingRooms = state.rooms.filter((r) => r.buildingId === building.id);
        const buildingSeats = state.seats.filter((s) =>
          buildingRooms.some((r) => r.id === s.roomId),
        );
        const vacant = buildingSeats.filter((s) => !s.tenantId).length;

        return (
          <section key={building.id} className="mt-8 overflow-hidden rounded-3xl border border-line bg-white">
            <div className="flex flex-wrap items-center gap-3 border-b border-line px-6 py-5">
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-2xl font-semibold text-pine">
                  {building.name}
                </h2>
                <p className="mt-0.5 text-sm text-muted">
                  {building.area} · {buildingRooms.length} {t("roomsWord")} ·{" "}
                  {buildingSeats.length} {t("seatsWord")} · {vacant} {t("vacantWord")} · {t("deadlineWord")}{" "}
                  {building.deadlineDay}th
                  {building.lateFee > 0 ? ` · ${t("lateFee")} ${taka(building.lateFee)}` : ""}
                  {building.rentIncreaseNote ? ` · ${building.rentIncreaseNote}` : ""}
                </p>
              </div>
              <button type="button" className={btnGhost} onClick={() => setIncreaseFor(building)}>
                {t("rentIncrease")}
              </button>
              <button type="button" className={btnGhost} onClick={() => setSettingsFor(building)}>
                {t("settings")}
              </button>
              <button type="button" className={btnPrimary} onClick={() => setRoomsFor(building)}>
                + {t("addRooms")}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 border-b border-line bg-mist/60 px-6 py-4">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-jade">
                  {bn ? "বাসিন্দাদের বিল্ডিং কোড" : "Resident building code"}
                </p>
                <p className="mt-0.5 font-display text-2xl font-bold tracking-[0.18em] text-pine">{building.joinCode ?? "—"}</p>
                <p className="mt-0.5 text-sm text-muted">
                  {bn
                    ? `বাসিন্দাদের বলুন: varakhata.vercel.app-এ গিয়ে ${building.joinCode ?? ""} কোডটা লিখলেই হবে।`
                    : `Tell residents: go to varakhata.vercel.app and enter code ${building.joinCode ?? ""}.`}
                </p>
              </div>
              <button
                type="button" className={btnGhost}
                onClick={async () => {
                  try { await navigator.clipboard.writeText(building.joinCode ?? ""); setCopied(building.id); } catch { /* clipboard unavailable */ }
                }}
              >
                {copied === building.id ? "✓ " + (bn ? "কপি হয়েছে" : "Copied") : bn ? "কোড কপি করুন" : "Copy code"}
              </button>
              <a
                className="rounded-full bg-[#128C4B] px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 active:scale-95"
                target="_blank" rel="noreferrer"
                href={`https://wa.me/?text=${encodeURIComponent(bn ? `আসসালামু আলাইকুম। varakhata.vercel.app ওয়েবসাইটে গিয়ে ${building.joinCode ?? ""} কোডটা লিখুন, তাহলেই ${building.name}-এর তথ্য পাবেন। নিজের রুম-সিট বেছে তথ্য দিন, অথবা মোবাইল নম্বর দিয়ে বিল দেখুন। লগইন লাগবে না।` : `Assalamu alaikum. Go to varakhata.vercel.app and enter code ${building.joinCode ?? ""} to open ${building.name}. Choose your room/seat or check your bill with your mobile number. No login needed.`)}`}
              >
                WhatsApp
              </a>
            </div>

            {floors.length === 0 ? (
              <p className="px-6 py-10 text-center text-sm text-muted">
                {t("noRoomsYet")}
              </p>
            ) : (
              floors.map((floor) => {
                const rooms = buildingRooms
                  .filter((r) => r.floorId === floor.id)
                  .sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true }));
                if (rooms.length === 0) return null;
                return (
                  <div key={floor.id} className="border-b border-line px-6 py-5 last:border-b-0">
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
                      {t("floor")} {floor.number}
                    </p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {rooms.map((room) => {
                        const seats = state.seats.filter((s) => s.roomId === room.id);
                        return (
                          <div key={room.id} className="rounded-2xl border border-line bg-stone p-4">
                            <div className="flex items-baseline justify-between">
                              <p className="font-semibold text-pine">
                                Room {room.number}
                                {room.flat ? <span className="text-muted"> · {room.flat}</span> : null}
                              </p>
                              <span className="text-xs font-semibold text-muted">
                                {room.mode === "seat" ? `${seats.length} ${t("seatsWord")}` : t("wholeRoom")}
                              </span>
                            </div>
                            <div className="mt-3 space-y-2">
                              {seats.map((seat) => {
                                const tenant = state.tenants.find((t) => t.id === seat.tenantId);
                                return (
                                  <div key={seat.id} className="flex items-center gap-2 text-sm">
                                    <span
                                      className={`h-2 w-2 shrink-0 rounded-full ${tenant ? "bg-jade" : "bg-[#D8C58A]"}`}
                                    />
                                    <span className="min-w-0 flex-1 truncate text-ink">
                                      {room.mode === "seat" ? `${seat.label} · ` : ""}
                                      {tenant ? tenant.name : <span className="text-muted">{t("vacant")}</span>}
                                    </span>
                                    {editingSeat === seat.id ? (
                                      <span className="flex items-center gap-1">
                                        <input
                                          autoFocus
                                          type="number"
                                          min={0}
                                          value={seatRent}
                                          onChange={(e) => setSeatRent(e.target.value)}
                                          className="w-20 rounded-lg border border-jade px-2 py-1 text-sm outline-none"
                                        />
                                        <button
                                          type="button"
                                          className="rounded-lg bg-pine px-2.5 py-1 text-xs font-semibold text-white"
                                          onClick={() => {
                                            const v = Number(seatRent);
                                            if (v > 0) updateSeatRent(seat.id, v);
                                            setEditingSeat(null);
                                          }}
                                        >
                                          Save
                                        </button>
                                      </span>
                                    ) : (
                                      <button
                                        type="button"
                                        title={t("tapEditSeatRent")}
                                        className="font-semibold text-pine hover:text-jade"
                                        onClick={() => {
                                          setEditingSeat(seat.id);
                                          setSeatRent(String(seat.rent));
                                        }}
                                      >
                                        {taka(seat.rent)}
                                      </button>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </section>
        );
      })}

      {addBuilding && <AddBuildingModal onClose={() => setAddBuilding(false)} />}
      {roomsFor && <AddRoomsModal building={roomsFor} onClose={() => setRoomsFor(null)} />}
      {settingsFor && <SettingsModal building={settingsFor} onClose={() => setSettingsFor(null)} />}
      {increaseFor && <RentIncreaseModal building={increaseFor} onClose={() => setIncreaseFor(null)} />}
    </div>
  );
}
