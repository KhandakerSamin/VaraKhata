"use client";

import { useMemo, useState } from "react";
import {
  Field,
  Modal,
  btnGhost,
  btnPrimary,
  inputCls,
} from "@/components/ui";
import { seatLocation, taka, useStore } from "@/lib/store";
import { useLang } from "@/lib/i18n";
import AgreementModal from "@/components/Agreement";
import type { Tenant } from "@/lib/store";

function AddTenantModal({ onClose }: { onClose: () => void }) {
  const { t } = useLang();
  const { state, addTenant } = useStore();
  const vacantSeats = state.seats.filter((s) => !s.tenantId);
  const [seatId, setSeatId] = useState(vacantSeats[0]?.id ?? "");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [fatherName, setFatherName] = useState("");
  const [fatherPhone, setFatherPhone] = useState("");
  const [bkash, setBkash] = useState("");
  const [facebook, setFacebook] = useState("");
  const [nid, setNid] = useState("");

  const seat = state.seats.find((s) => s.id === seatId);
  const room = seat && state.rooms.find((r) => r.id === seat.roomId);
  const building = room && state.buildings.find((b) => b.id === room.buildingId);
  const advance = seat && building ? seat.rent * building.advanceMonths : 0;
  const valid =
    seatId && name.trim() && phone.trim() && fatherName.trim() && fatherPhone.trim();

  return (
    <Modal title={t("addTenant")} onClose={onClose}>
      {vacantSeats.length === 0 ? (
        <p className="text-sm text-muted">
          {t("noVacantAddRooms")}
        </p>
      ) : (
        <div className="space-y-4">
          <Field label={t("vacantSeatReq")}>
            <select className={inputCls} value={seatId} onChange={(e) => setSeatId(e.target.value)}>
              {vacantSeats.map((s) => (
                <option key={s.id} value={s.id}>
                  {seatLocation(state, s.id)} — {taka(s.rent)}/month
                </option>
              ))}
            </select>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("tenantNameReq")}>
              <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label={t("phoneReq")}>
              <input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="017..." />
            </Field>
            <Field label={t("fatherNameReq")}>
              <input className={inputCls} value={fatherName} onChange={(e) => setFatherName(e.target.value)} />
            </Field>
            <Field label={t("fatherPhoneReq")}>
              <input className={inputCls} value={fatherPhone} onChange={(e) => setFatherPhone(e.target.value)} placeholder="018..." />
            </Field>
            <Field label={t("bkashOptShort")}>
              <input className={inputCls} value={bkash} onChange={(e) => setBkash(e.target.value)} />
            </Field>
            <Field label={t("facebookOptShort")}>
              <input className={inputCls} value={facebook} onChange={(e) => setFacebook(e.target.value)} />
            </Field>
          </div>
          <Field label={t("nidOptional")}>
            <input className={inputCls} value={nid} onChange={(e) => setNid(e.target.value)} />
          </Field>
          {seat && building && (
            <p className="rounded-2xl bg-stone p-4 text-sm text-muted">
              {t("moveInPayment")}: {taka(seat.rent)} {t("firstMonth")}
              {building.advanceMonths > 0
                ? ` + ${taka(advance)} ${t("advanceWord")} (${building.advanceMonths} ${building.advanceMonths > 1 ? t("twoMonths").replace("2 ","")+"s" : t("oneMonth").replace("1 ","")}) = ${taka(seat.rent + advance)}`
                : ` · ${t("noAdvanceBuilding")}`}
            </p>
          )}
        </div>
      )}
      <div className="mt-6 flex gap-3">
        <button
          type="button"
          disabled={!valid}
          className={`${btnPrimary} flex-1`}
          onClick={() => {
            addTenant({
              name: name.trim(),
              phone: phone.trim(),
              fatherName: fatherName.trim(),
              fatherPhone: fatherPhone.trim(),
              bkash: bkash.trim() || undefined,
              facebook: facebook.trim() || undefined,
              nid: nid.trim() || undefined,
              seatId,
              moveIn: new Date().toISOString().slice(0, 10),
              advancePaid: advance,
            });
            onClose();
          }}
        >
          Add resident
        </button>
        <button type="button" className={btnGhost} onClick={onClose}>{t("cancel")}</button>
      </div>
    </Modal>
  );
}

export default function TenantsPage() {
  const { state, setTenantStatus, createInvite, approveInvite, rejectInvite } =
    useStore();
  const { t } = useLang();
  const [copied, setCopied] = useState("");
  const vacantSeats = state.seats.filter((s) => !s.tenantId);
  const pendingInvites = state.invites.filter((i) => i.status === "submitted");
  const [add, setAdd] = useState(false);
  const [agreementFor, setAgreementFor] = useState<Tenant | null>(null);
  const [query, setQuery] = useState("");

  const tenants = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.tenants
      .filter((t) => t.status !== "left")
      .filter(
        (t) =>
          !q ||
          t.name.toLowerCase().includes(q) ||
          t.phone.includes(q) ||
          seatLocation(state, t.seatId).toLowerCase().includes(q),
      )
      .sort((a, b) =>
        seatLocation(state, a.seatId).localeCompare(
          seatLocation(state, b.seatId),
          undefined,
          { numeric: true },
        ),
      );
  }, [state, query]);

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-jade">
            {t("tenants")}
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-[-0.02em] text-pine">
            {tenants.length} {t("tenants")}
          </h1>
          <p className="mt-2 text-muted">
            {vacantSeats.length} {t("vacantSeats")}
          </p>
        </div>
        <button type="button" className={btnPrimary} onClick={() => setAdd(true)}>
          + {t("addTenant")}
        </button>
      </div>


      {/* Pending resident approvals from invite links */}
      {pendingInvites.length > 0 && (
        <div className="mt-6 overflow-hidden rounded-3xl border border-line bg-white">
          <div className="border-b border-line px-6 py-5">
            <h2 className="font-display text-2xl font-semibold text-pine">
              {t("pendingApprovals")}
            </h2>
          </div>
          <div className="divide-y divide-line">
            {pendingInvites.map((invite) => (
              <div
                key={invite.id}
                className="flex flex-wrap items-center gap-3 px-6 py-4 text-sm"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-pine">
                    {invite.submission?.name} · {invite.submission?.phone}
                  </p>
                  <p className="truncate text-muted">
                    {seatLocation(state, invite.seatId)} · {t("fatherName")}:{" "}
                    {invite.submission?.fatherName} ·{" "}
                    {invite.submission?.fatherPhone}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => approveInvite(invite.id)}
                  className="rounded-full bg-jade px-4 py-2 text-sm font-semibold text-white transition hover:bg-pine"
                >
                  {t("approve")}
                </button>
                <button
                  type="button"
                  onClick={() => rejectInvite(invite.id)}
                  className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-muted transition hover:border-red-300 hover:text-red-700"
                >
                  {t("reject")}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Invite links for vacant seats */}
      <div className="mt-6 overflow-hidden rounded-3xl border border-line bg-white">
        <div className="border-b border-line px-6 py-5">
          <h2 className="font-display text-2xl font-semibold text-pine">
            {t("inviteTitle")}
          </h2>
          <p className="mt-1 text-sm text-muted">{t("inviteNote")}</p>
        </div>
        {vacantSeats.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-muted">
            {t("noVacant")}
          </p>
        ) : (
          <div className="divide-y divide-line">
            {vacantSeats.map((seat) => {
              const open = state.invites.find(
                (i) => i.seatId === seat.id && i.status === "open",
              );
              const link = open
                ? `${typeof window !== "undefined" ? window.location.origin : ""}/join/${open.code}`
                : "";
              return (
                <div
                  key={seat.id}
                  className="flex flex-wrap items-center gap-3 px-6 py-4 text-sm"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-pine">
                      {seatLocation(state, seat.id)}
                    </p>
                    <p className="truncate text-muted">
                      {t("seatRent")}: {taka(seat.rent)}
                      {open ? ` · ${link}` : ""}
                    </p>
                  </div>
                  {open ? (
                    <>
                      <button
                        type="button"
                        className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-pine transition hover:border-jade hover:text-jade"
                        onClick={async () => {
                          await navigator.clipboard.writeText(link);
                          setCopied(open.id);
                        }}
                      >
                        {copied === open.id ? t("copied") : t("copyLink")}
                      </button>
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(link)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-full border border-[#BFE6D2] bg-[#EAF7F0] px-4 py-2 text-sm font-semibold text-[#0B7558] transition hover:border-jade"
                      >
                        WhatsApp
                      </a>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="rounded-full bg-pine px-4 py-2 text-sm font-semibold text-white transition hover:bg-jade"
                      onClick={() => createInvite(seat.id)}
                    >
                      {t("generateInvite")}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <input
        className={`${inputCls} mt-6 max-w-md`}
        placeholder={t("searchTenants")}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      <div className="mt-6 overflow-hidden rounded-3xl border border-line bg-white">
        {tenants.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-muted">
            No residents match your search.
          </p>
        ) : (
          <div className="divide-y divide-line">
            {tenants.map((tenant) => {
              const seat = state.seats.find((s) => s.id === tenant.seatId);
              return (
                <div key={tenant.id} className="flex flex-wrap items-center gap-3 px-6 py-4 text-sm">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-mist font-display text-base font-semibold text-pine">
                    {tenant.name.charAt(0)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-pine">
                      {tenant.name}
                      {tenant.status === "notice" && (
                        <span className="ml-2 rounded-full bg-[#F7ECD2] px-2.5 py-0.5 text-[11px] font-semibold text-[#7A5A12]">
                          Leaving — notice given
                        </span>
                      )}
                    </p>
                    <p className="truncate text-muted">
                      {seatLocation(state, tenant.seatId)} · {tenant.phone}
                    </p>
                    <p className="truncate text-xs text-muted">
                      Father: {tenant.fatherName} · {tenant.fatherPhone}
                      {tenant.advancePaid > 0
                        ? ` · advance ${taka(tenant.advancePaid)} held`
                        : ""}
                    </p>
                  </div>
                  <span className="font-semibold text-pine">
                    {seat ? `${taka(seat.rent)}/mo` : ""}
                  </span>
                  <button
                    type="button"
                    className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-pine transition hover:border-jade hover:text-jade"
                    onClick={() => setAgreementFor(tenant)}
                  >
                    {t("agreement")}
                  </button>
                  {tenant.status === "active" ? (
                    <button
                      type="button"
                      className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-pine transition hover:border-jade hover:text-jade"
                      onClick={() => setTenantStatus(tenant.id, "notice")}
                    >
                      Give notice
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-pine transition hover:border-red-300 hover:text-red-700"
                      onClick={() => {
                        if (
                          confirm(
                            `${tenant.name} leaves now? Final month adjusts from advance (${taka(tenant.advancePaid)} held). Seat becomes vacant.`,
                          )
                        )
                          setTenantStatus(tenant.id, "left");
                      }}
                    >
                      Complete leave
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {add && <AddTenantModal onClose={() => setAdd(false)} />}
      {agreementFor && (
        <AgreementModal tenant={agreementFor} onClose={() => setAgreementFor(null)} />
      )}
    </div>
  );
}
