"use client";

import { useState } from "react";
import { useLang } from "@/lib/i18n";
import {
  monthKey,
  monthLabel,
  seatLocation,
  taka,
  useStore,
  type Seat,
  type State,
} from "@/lib/store";

function nextMonthLabel() {
  const now = new Date();
  return monthLabel(monthKey(new Date(now.getFullYear(), now.getMonth() + 1, 1)));
}

function vacancyText(state: State, seat: Seat, freeing: boolean, lang: "en" | "bn") {
  const room = state.rooms.find((r) => r.id === seat.roomId);
  const building = room && state.buildings.find((b) => b.id === room.buildingId);
  const utility =
    building?.utilityMode === "separate" ? building.utilityAmount : 0;
  if (lang === "bn") {
    return [
      `সিট খালি আছে — ${building?.area ?? ""}`,
      `${seatLocation(state, seat.id)}`,
      `ভাড়া: ${taka(seat.rent)}/মাস${utility ? ` + ইউটিলিটি ${taka(utility)}` : " (ইউটিলিটি অন্তর্ভুক্ত)"}`,
      freeing ? `পাওয়া যাবে: ${nextMonthLabel()} থেকে` : "এখনই ওঠা যাবে",
      building?.advanceMonths
        ? `অগ্রিম: ${building.advanceMonths} মাস`
        : "অগ্রিম লাগবে না",
      "আগ্রহী হলে এই নম্বরে যোগাযোগ করুন। — VaraKhata",
    ].join("\n");
  }
  return [
    `Seat available — ${building?.area ?? ""}`,
    seatLocation(state, seat.id),
    `Rent: ${taka(seat.rent)}/month${utility ? ` + utility ${taka(utility)}` : " (utility included)"}`,
    freeing ? `Available from ${nextMonthLabel()}` : "Available now",
    building?.advanceMonths
      ? `Advance: ${building.advanceMonths} month${building.advanceMonths > 1 ? "s" : ""}`
      : "No advance",
    "Interested? Reply on this number. — VaraKhata",
  ].join("\n");
}

export default function VacanciesPage() {
  const { state, updateBuilding } = useStore();
  const { lang, t } = useLang();
  const [copied, setCopied] = useState("");

  const heldSeatIds = new Set(
    state.holds
      .filter(
        (h) =>
          h.status === "active" &&
          h.seatId &&
          new Date(h.expiresAt).getTime() > Date.now(),
      )
      .map((h) => h.seatId as string),
  );

  const vacant = state.seats.filter((s) => !s.tenantId);
  const freeing = state.seats.filter((s) => {
    const tenant = state.tenants.find((x) => x.id === s.tenantId);
    return tenant?.status === "notice";
  });

  const card = (seat: Seat, isFreeing: boolean) => {
    const room = state.rooms.find((r) => r.id === seat.roomId);
    const building = room && state.buildings.find((b) => b.id === room.buildingId);
    const tenant = state.tenants.find((x) => x.id === seat.tenantId);
    const text = vacancyText(state, seat, isFreeing, lang);
    return (
      <article
        key={seat.id}
        className="flex flex-col rounded-3xl border border-line bg-white p-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-semibold text-pine">{seatLocation(state, seat.id)}</h3>
            <p className="mt-0.5 text-sm text-muted">{building?.area}</p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                isFreeing
                  ? "bg-[#F7ECD2] text-[#7A5A12]"
                  : "bg-mist text-pine"
              }`}
            >
              {isFreeing ? t("availableNextMonth") : t("availableNow")}
            </span>
            {heldSeatIds.has(seat.id) && (
              <span className="rounded-full bg-pine px-3 py-1 text-xs font-semibold text-white">
                {t("heldWord")}
              </span>
            )}
            {building?.listingsVerified && (
              <span className="rounded-full bg-mist px-3 py-1 text-xs font-semibold text-pine">
                ✓ {t("verifiedWord")}
              </span>
            )}
          </div>
        </div>
        <p className="mt-4 font-display text-3xl font-semibold text-pine">
          {taka(seat.rent)}
          <span className="text-base font-normal text-muted">{t("perMonthShort")}</span>
        </p>
        {building?.utilityMode === "separate" && (
          <p className="mt-1 text-sm text-muted">
            + {t("utilityWord")} {taka(building.utilityAmount)}
          </p>
        )}
        {isFreeing && tenant && (
          <p className="mt-2 text-sm text-muted">
            {t("currentTenant")}: {tenant.name}
          </p>
        )}
        <pre className="mt-4 flex-1 whitespace-pre-wrap rounded-2xl bg-stone p-4 font-sans text-[13px] leading-relaxed text-muted">
          {text}
        </pre>
        <div className="mt-4 flex gap-2">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(text)}`}
            target="_blank"
            rel="noreferrer"
            className="flex-1 rounded-full bg-jade px-4 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-pine"
          >
            {t("shareWhatsApp")}
          </a>
          <button
            type="button"
            className="rounded-full border border-line bg-white px-4 py-2.5 text-sm font-semibold text-pine transition hover:border-jade"
            onClick={async () => {
              await navigator.clipboard.writeText(text);
              setCopied(seat.id);
            }}
          >
            {copied === seat.id ? t("copied") : t("copyText")}
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-jade">
        {t("vacancies")}
      </p>
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-[-0.02em] text-pine">
        {t("vacanciesTitle")}
      </h1>
      <p className="mt-2 max-w-2xl text-muted">{t("vacanciesNote")}</p>

      {state.buildings.length > 0 && (
        <section className="mt-8 rounded-3xl border border-line bg-white p-6">
          <h2 className="font-display text-2xl font-semibold text-pine">
            {t("verifiedToggle")}
          </h2>
          <p className="mt-1 text-sm text-muted">{t("verifiedNote")}</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {state.buildings.map((building) => (
              <div
                key={building.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-stone p-4"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-pine">{building.name}</p>
                  <p className="mt-0.5 truncate text-sm text-muted">{building.area}</p>
                  {building.listingsVerified && (
                    <span className="mt-1.5 inline-block rounded-full bg-mist px-3 py-1 text-xs font-semibold text-pine">
                      ✓ {t("verifiedWord")}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={!!building.listingsVerified}
                  aria-label={`${t("verifiedToggle")} — ${building.name}`}
                  onClick={() =>
                    updateBuilding(building.id, {
                      listingsVerified: !building.listingsVerified,
                    })
                  }
                  className={`relative h-6 w-11 shrink-0 rounded-full transition ${building.listingsVerified ? "bg-jade" : "bg-line"}`}
                >
                  <span
                    className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${building.listingsVerified ? "left-[22px]" : "left-0.5"}`}
                  />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {vacant.length === 0 && freeing.length === 0 ? (
        <p className="mt-8 rounded-3xl border border-line bg-white px-6 py-10 text-center text-sm text-muted">
          {t("noVacancies")}
        </p>
      ) : (
        <>
          {vacant.length > 0 && (
            <section className="mt-8">
              <h2 className="font-display text-2xl font-semibold text-pine">
                {t("vacantNow")} · {vacant.length}
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {vacant.map((seat) => card(seat, false))}
              </div>
            </section>
          )}
          {freeing.length > 0 && (
            <section className="mt-10">
              <h2 className="font-display text-2xl font-semibold text-pine">
                {t("freeingNextMonth")} · {freeing.length}
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {freeing.map((seat) => card(seat, true))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
