"use client";

import Logo from "@/components/Logo";
import { Modal, btnGhost, btnPrimary } from "@/components/ui";
import { seatLocation, taka, useStore, type Tenant } from "@/lib/store";
import { useLang } from "@/lib/i18n";

/** Printable bilingual rent agreement for one resident. */
export default function AgreementModal({
  tenant,
  onClose,
}: {
  tenant: Tenant;
  onClose: () => void;
}) {
  const { state } = useStore();
  const { t } = useLang();
  const seat = state.seats.find((s) => s.id === tenant.seatId);
  const room = seat && state.rooms.find((r) => r.id === seat.roomId);
  const building = room && state.buildings.find((b) => b.id === room.buildingId);
  const today = new Date().toISOString().slice(0, 10);

  const rows: [string, string][] = [
    ["Resident / বাসিন্দা", tenant.name],
    ["Father's name / পিতার নাম", tenant.fatherName],
    ["Resident phone / বাসিন্দার ফোন", tenant.phone],
    ["Father's phone / পিতার ফোন", tenant.fatherPhone],
    ...(tenant.nid ? [["NID / জাতীয় পরিচয়পত্র", tenant.nid] as [string, string]] : []),
    ["Building / ভবন", building ? `${building.name}, ${building.area}` : "—"],
    ["Room / seat · রুম / সিট", seatLocation(state, tenant.seatId)],
    ["Monthly rent / মাসিক ভাড়া", seat ? taka(seat.rent) : "—"],
    [
      "Utility / ইউটিলিটি",
      building?.utilityMode === "separate"
        ? `${taka(building.utilityAmount)} / month`
        : "Included in rent / ভাড়ার মধ্যে অন্তর্ভুক্ত",
    ],
    ["Advance held / জমা অগ্রিম", taka(tenant.advancePaid)],
    ["Move-in date / ওঠার তারিখ", tenant.moveIn],
    [
      "Pay by / পরিশোধের শেষ তারিখ",
      building ? `Day ${building.deadlineDay} of each month / প্রতি মাসের ${building.deadlineDay} তারিখ` : "—",
    ],
    [
      "Late fee / বিলম্ব ফি",
      building && building.lateFee > 0 ? taka(building.lateFee) : "None / নেই",
    ],
  ];

  const rules = [
    "Rent must be paid by the deadline each month. / প্রতি মাসে নির্ধারিত তারিখের মধ্যে ভাড়া পরিশোধ করতে হবে।",
    "Give notice at the start of the final month before leaving; the final month adjusts from the advance. / ছাড়ার আগের শেষ মাসের শুরুতে জানাতে হবে; শেষ মাসের ভাড়া অগ্রিম থেকে সমন্বয় হবে।",
    "Keep the room, bathroom and common areas clean; report damage or problems to the manager promptly. / রুম, বাথরুম ও সাধারণ জায়গা পরিষ্কার রাখতে হবে; কোনো ক্ষতি বা সমস্যা হলে দ্রুত ব্যবস্থাপককে জানাতে হবে।",
    "No subletting or handing the seat to another person without the manager's permission. / ব্যবস্থাপকের অনুমতি ছাড়া সিট অন্য কাউকে দেওয়া যাবে না।",
    "Guests and noise must respect other residents, especially at night. / অতিথি ও শব্দের ক্ষেত্রে অন্য বাসিন্দাদের প্রতি সম্মান রাখতে হবে, বিশেষ করে রাতে।",
  ];

  return (
    <Modal title={t("rentAgreement")} onClose={onClose}>
      <div id="receipt" className="rounded-2xl border border-line bg-white p-6">
        <div className="flex items-center justify-between border-b border-line pb-4">
          <Logo markClassName="h-10 w-10" />
          <span className="text-xs font-semibold text-muted">{today}</span>
        </div>
        <h3 className="mt-5 text-center font-display text-2xl font-semibold text-pine">
          Rent Agreement
        </h3>
        <p className="text-center font-bangla text-lg font-semibold text-jade">
          ভাড়া চুক্তি
        </p>

        <dl className="mt-5 space-y-2.5 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4">
              <dt className="text-muted">{k}</dt>
              <dd className="text-right font-semibold text-pine">{v}</dd>
            </div>
          ))}
        </dl>

        <h4 className="mt-6 text-sm font-bold uppercase tracking-[0.14em] text-pine">
          Rules / নিয়মাবলী
        </h4>
        <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-ink">
          {rules.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ol>

        <div className="mt-10 grid grid-cols-3 gap-4 text-center text-xs text-muted">
          <div>
            <div className="border-t border-ink/40 pt-2">Resident signature<br />বাসিন্দার স্বাক্ষর</div>
          </div>
          <div>
            <div className="border-t border-ink/40 pt-2">Manager signature<br />ব্যবস্থাপকের স্বাক্ষর</div>
          </div>
          <div>
            <div className="border-t border-ink/40 pt-2">Date<br />তারিখ</div>
          </div>
        </div>
      </div>
      <div className="mt-5 flex gap-3 print:hidden">
        <button type="button" className={`${btnPrimary} flex-1`} onClick={() => window.print()}>
          {t("printAgreement")}
        </button>
        <button type="button" className={btnGhost} onClick={onClose}>
          {t("close")}
        </button>
      </div>
    </Modal>
  );
}
