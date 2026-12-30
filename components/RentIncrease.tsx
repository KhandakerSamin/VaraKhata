"use client";

import { useMemo, useState } from "react";
import { Field, Modal, btnGhost, btnPrimary, inputCls } from "@/components/ui";
import {
  monthKey,
  monthLabel,
  taka,
  useStore,
  type Building,
} from "@/lib/store";
import { useLang } from "@/lib/i18n";

/** Bulk rent increase for one building, with preview. */
export default function RentIncreaseModal({
  building,
  onClose,
}: {
  building: Building;
  onClose: () => void;
}) {
  const { state, applyRentIncrease } = useStore();
  const { t } = useLang();
  const [mode, setMode] = useState<"percent" | "fixed">("percent");
  const [value, setValue] = useState("5");
  const [month, setMonth] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 1);
    return monthKey(d);
  });
  const [done, setDone] = useState<number | null>(null);

  const rooms = state.rooms.filter((r) => r.buildingId === building.id);
  const manualSeats = state.seats.filter(
    (s) => s.rentManual && rooms.some((r) => r.id === s.roomId),
  ).length;
  const v = Number(value) || 0;
  const example = rooms[0];
  const exampleNew = useMemo(() => {
    if (!example) return 0;
    return mode === "percent"
      ? Math.round(example.rent * (1 + v / 100))
      : example.rent + v;
  }, [example, mode, v]);

  return (
    <Modal title={`${t("rentIncrease")} — ${building.name}`} onClose={onClose}>
      <p className="text-sm leading-relaxed text-muted">{t("rentIncreaseNote")}</p>
      {building.rentIncreaseNote && (
        <p className="mt-3 rounded-2xl bg-mist px-4 py-2.5 text-sm font-medium text-pine">
          {building.rentIncreaseNote}
        </p>
      )}

      <div className="mt-5 space-y-4">
        <Field label={t("increaseBy")}>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ["percent", t("percentWord")],
                ["fixed", t("fixedWord")],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                  mode === m
                    ? "border-pine bg-pine text-white"
                    : "border-line bg-white text-pine hover:border-jade"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={mode === "percent" ? "%" : "৳"}>
            <input
              className={inputCls}
              type="number"
              min={0}
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          </Field>
          <Field label={t("effectiveFrom")}>
            <input
              className={inputCls}
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            />
          </Field>
        </div>

        <div className="rounded-2xl bg-stone p-4 text-sm text-muted">
          <p className="font-semibold text-pine">{t("previewWord")}</p>
          {example && (
            <p className="mt-1">
              {t("exampleRoom")} {example.number}: {taka(example.rent)} →{" "}
              <span className="font-semibold text-pine">{taka(exampleNew)}</span>
            </p>
          )}
          <p className="mt-1">
            {rooms.length} {t("roomsWord")} · {monthLabel(month)}
            {manualSeats > 0
              ? ` · ${manualSeats} ${t("manualSeatsKept")}`
              : ""}
          </p>
        </div>
      </div>

      {done !== null ? (
        <p className="mt-5 rounded-2xl bg-mist px-4 py-3 text-sm font-semibold text-pine">
          ✓ {t("increaseDone")} {done} {t("roomsWord2")}
        </p>
      ) : null}

      <div className="mt-6 flex gap-3">
        <button
          type="button"
          disabled={v <= 0 || rooms.length === 0}
          className={`${btnPrimary} flex-1`}
          onClick={() => {
            if (!confirm(t("increaseConfirm"))) return;
            setDone(
              applyRentIncrease({
                buildingId: building.id,
                mode,
                value: v,
                effectiveMonth: month,
              }),
            );
          }}
        >
          {t("applyIncrease")}
        </button>
        <button type="button" className={btnGhost} onClick={onClose}>
          {t("close")}
        </button>
      </div>
    </Modal>
  );
}
