"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { feedItems, matchesWaitlist } from "@/lib/feed";
import { useLang, type DictKey } from "@/lib/i18n";
import { taka, useStore, type LeadStage } from "@/lib/store";
import { waNumber } from "@/lib/whatsapp";

const STAGES: { key: LeadStage; label: DictKey; pill: string }[] = [
  { key: "interested", label: "stageInterested", pill: "bg-[#E4EBFB] text-[#2B4A8C]" },
  { key: "visited", label: "stageVisited", pill: "bg-[#F7ECD2] text-[#7A5A12]" },
  { key: "booked", label: "stageBooked", pill: "bg-mist text-pine" },
];

function VerifiedSwitch({
  on,
  label,
  onToggle,
}: {
  on: boolean;
  label: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onToggle}
      className={`relative h-6 w-11 shrink-0 rounded-full transition ${on ? "bg-jade" : "bg-line"}`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "left-[22px]" : "left-0.5"}`}
      />
    </button>
  );
}

export default function LeadsPage() {
  const {
    state,
    setLeadStage,
    deleteLead,
    moderateListing,
    deleteWaitlist,
    resolveReport,
    setHoldStatus,
    setListingVerified,
  } = useStore();
  const { lang, t } = useLang();
  const items = useMemo(() => feedItems(state), [state]);
  const pending = state.listings.filter((l) => l.status === "pending");
  const published = state.listings.filter((l) => l.status === "published");
  const holds = [...state.holds].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const openReports = state.reports.filter((r) => r.status === "open");
  const resolvedReports = state.reports.filter((r) => r.status !== "open");

  // Tick every minute so hold countdowns / expiry stay current.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  const countdown = (expiresAt: string) => {
    const ms = Math.max(0, new Date(expiresAt).getTime() - now);
    const totalMin = Math.floor(ms / 60_000);
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    const left =
      lang === "bn"
        ? h > 0
          ? `${h} ঘণ্টা ${m} মিনিট`
          : `${m} মিনিট`
        : h > 0
          ? `${h}h ${m}m`
          : `${m}m`;
    return `${t("expiresIn")} ${left}`;
  };

  const waLead = (name: string, title: string) =>
    lang === "bn"
      ? `আসসালামু আলাইকুম ${name}, VaraKhata টু-লেট ফিডে ${title} নিয়ে আপনার আগ্রহ পেয়েছি। সিটটি দেখতে কবে আসতে পারবেন?`
      : `Assalamu alaikum ${name}, thanks for your interest in ${title} on the VaraKhata To-Let feed. When would you like to visit?`;

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-jade">{t("leads")}</p>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-[-0.02em] text-pine">
            {t("leadsTitle")}
          </h1>
          <p className="mt-2 max-w-2xl text-muted">{t("leadsNote")}</p>
        </div>
        <Link
          href="/tolet"
          className="rounded-full border border-line bg-white px-5 py-2.5 text-sm font-semibold text-pine transition hover:border-jade"
        >
          {t("viewFeed")} →
        </Link>
      </div>

      {/* Pipeline */}
      {state.leads.length === 0 ? (
        <p className="mt-8 rounded-3xl border border-line bg-white px-6 py-10 text-center text-sm text-muted">
          {t("noLeads")}
        </p>
      ) : (
        <div className="mt-8 grid gap-4 lg:grid-cols-3">
          {STAGES.map((stage) => {
            const leads = state.leads.filter((l) => l.stage === stage.key);
            return (
              <section key={stage.key} className="rounded-3xl border border-line bg-white p-5">
                <h2 className="flex items-center justify-between font-display text-xl font-semibold text-pine">
                  {t(stage.label)}
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${stage.pill}`}>
                    {leads.length}
                  </span>
                </h2>
                <div className="mt-4 space-y-3">
                  {leads.map((lead) => (
                    <article key={lead.id} className="rounded-2xl border border-line bg-stone p-4">
                      <p className="font-semibold text-pine">{lead.name}</p>
                      <p className="mt-0.5 text-sm text-muted">{lead.listingTitle}</p>
                      <p className="mt-0.5 text-sm text-muted">{lead.phone} · {lead.date}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <a
                          href={`https://wa.me/${waNumber(lead.phone)}?text=${encodeURIComponent(waLead(lead.name, lead.listingTitle))}`}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-full bg-jade px-4 py-2 text-sm font-semibold text-white transition hover:bg-pine"
                        >
                          {t("contactWhatsApp")}
                        </a>
                        {STAGES.filter((s) => s.key !== stage.key).map((s) => (
                          <button
                            key={s.key}
                            type="button"
                            className="rounded-full border border-line bg-white px-3 py-2 text-xs font-semibold text-pine transition hover:border-jade"
                            onClick={() => setLeadStage(lead.id, s.key)}
                          >
                            {t("moveTo")} {t(s.label)}
                          </button>
                        ))}
                        <button
                          type="button"
                          className="rounded-full px-3 py-2 text-xs font-semibold text-muted transition hover:text-[#93302A]"
                          onClick={() => deleteLead(lead.id)}
                        >
                          {t("remove")}
                        </button>
                      </div>
                    </article>
                  ))}
                  {leads.length === 0 && <p className="text-sm text-muted">—</p>}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Booking holds */}
      <section className="mt-6 rounded-3xl border border-line bg-white p-6">
        <h2 className="font-display text-2xl font-semibold text-pine">
          {t("holdsTitle")} · {holds.length}
        </h2>
        {holds.length === 0 ? (
          <p className="mt-3 text-sm text-muted">{t("noHolds")}</p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {holds.map((hold) => {
              const expired =
                hold.status === "expired" ||
                (hold.status === "active" && new Date(hold.expiresAt).getTime() <= now);
              const live = hold.status === "active" && !expired;
              const pill = expired
                ? "bg-[#F9E8E6] text-[#93302A]"
                : hold.status === "confirmed"
                  ? "bg-mist text-pine"
                  : hold.status === "released"
                    ? "bg-stone text-muted"
                    : "bg-[#F7ECD2] text-[#7A5A12]";
              const pillLabel = expired
                ? t("expiredWord")
                : hold.status === "confirmed"
                  ? t("confirmedWord")
                  : hold.status === "released"
                    ? t("releasedWord")
                    : t("heldWord");
              return (
                <article key={hold.id} className="rounded-2xl border border-line bg-stone p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-semibold text-pine">{hold.title}</p>
                    <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${pill}`}>
                      {pillLabel}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted">
                    {hold.name} · {hold.phone}
                  </p>
                  <p className="mt-0.5 text-sm text-muted">
                    {t("tokenAmount")}: {hold.tokenAmount.toLocaleString("en-IN")}
                    {live ? ` · ${countdown(hold.expiresAt)}` : ""}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {live && (
                      <>
                        <button
                          type="button"
                          className="rounded-full bg-jade px-4 py-2 text-sm font-semibold text-white transition hover:bg-pine"
                          onClick={() => setHoldStatus(hold.id, "confirmed")}
                        >
                          {t("confirmWord")}
                        </button>
                        <button
                          type="button"
                          className="rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-pine transition hover:border-[#93302A] hover:text-[#93302A]"
                          onClick={() => setHoldStatus(hold.id, "released")}
                        >
                          {t("releaseWord")}
                        </button>
                      </>
                    )}
                    <a
                      href={`https://wa.me/${waNumber(hold.phone)}?text=${encodeURIComponent(
                        lang === "bn"
                          ? `আসসালামু আলাইকুম ${hold.name}, VaraKhata-তে ${hold.title} এর বুকিং হোল্ড নিয়ে যোগাযোগ করছি।`
                          : `Assalamu alaikum ${hold.name}, contacting you about your booking hold for ${hold.title} on VaraKhata.`,
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-pine transition hover:border-jade"
                    >
                      {t("contactWhatsApp")}
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Listing reports */}
      <section className="mt-6 rounded-3xl border border-line bg-white p-6">
        <h2 className="font-display text-2xl font-semibold text-pine">
          {t("listingReports")} · {openReports.length}
        </h2>
        {openReports.length === 0 ? (
          <p className="mt-3 text-sm text-muted">{t("noReports")}</p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {openReports.map((report) => (
              <article key={report.id} className="rounded-2xl border border-line bg-stone p-4">
                <p className="font-semibold text-pine">{report.title}</p>
                <p className="mt-1 text-sm text-muted">{report.reason}</p>
                <p className="mt-0.5 text-sm text-muted">
                  {[report.reporterName, report.reporterPhone, report.date]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="rounded-full bg-[#93302A] px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
                    onClick={() => resolveReport(report.id, "hidden")}
                  >
                    {t("hideListing")}
                  </button>
                  <button
                    type="button"
                    className="rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-pine transition hover:border-jade"
                    onClick={() => resolveReport(report.id, "dismissed")}
                  >
                    {t("dismissWord")}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
        {resolvedReports.length > 0 && (
          <ul className="mt-4 space-y-1 text-sm text-muted">
            {resolvedReports.map((report) => (
              <li key={report.id} className="flex flex-wrap items-center gap-x-2">
                <span className="line-through">{report.title}</span>
                <span>· {report.date}</span>
                <span className="rounded-full bg-stone px-2 py-0.5 text-xs font-semibold">
                  {report.status === "hidden" ? t("hideListing") : t("dismissWord")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Moderation */}
      <section className="mt-6 rounded-3xl border border-line bg-white p-6">
        <h2 className="font-display text-2xl font-semibold text-pine">
          {t("pendingListings")} · {pending.length}
        </h2>
        {pending.length === 0 ? (
          <p className="mt-3 text-sm text-muted">{t("noPendingListings")}</p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {pending.map((l) => (
              <article key={l.id} className="rounded-2xl border border-line bg-stone p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-semibold text-pine">
                    {l.type === "seat" ? t("seatWord") : t("roomWord")} · {l.area} · {taka(l.rent)}{t("perMonthShort")}
                  </p>
                  {l.verified && (
                    <span className="shrink-0 rounded-full bg-mist px-3 py-1 text-xs font-semibold text-pine">
                      ✓ {t("verifiedWord")}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-muted">
                  {l.posterName} · {l.phone} · {l.gender === "male" ? t("male") : l.gender === "female" ? t("female") : t("anyone")}
                  {l.utility > 0 ? ` · +${t("utilityWord")} ${taka(l.utility)}` : ""}
                </p>
                {l.details && <p className="mt-2 text-sm text-muted">{l.details}</p>}
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    className="rounded-full bg-jade px-4 py-2 text-sm font-semibold text-white transition hover:bg-pine"
                    onClick={() => moderateListing(l.id, "published")}
                  >
                    {t("publish")}
                  </button>
                  <button
                    type="button"
                    className="rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-pine transition hover:border-[#93302A] hover:text-[#93302A]"
                    onClick={() => moderateListing(l.id, "rejected")}
                  >
                    {t("reject")}
                  </button>
                  <a
                    href={`https://wa.me/${waNumber(l.phone)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-pine transition hover:border-jade"
                  >
                    {t("contactWhatsApp")}
                  </a>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3">
                  <span className="text-sm font-medium text-pine">{t("verifiedToggle")}</span>
                  <VerifiedSwitch
                    on={!!l.verified}
                    label={t("verifiedToggle")}
                    onToggle={() => setListingVerified(l.id, !l.verified)}
                  />
                </div>
              </article>
            ))}
          </div>
        )}

        {published.length > 0 && (
          <>
            <h3 className="mt-6 font-display text-xl font-semibold text-pine">
              {t("verifiedToggle")} · {published.length}
            </h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {published.map((l) => (
                <article
                  key={l.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-stone p-4"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-pine">
                      {l.type === "seat" ? t("seatWord") : t("roomWord")} · {l.area} · {taka(l.rent)}{t("perMonthShort")}
                    </p>
                    <p className="mt-0.5 truncate text-sm text-muted">
                      {l.posterName} · {l.phone}
                    </p>
                    {l.verified && (
                      <span className="mt-1.5 inline-block rounded-full bg-mist px-3 py-1 text-xs font-semibold text-pine">
                        ✓ {t("verifiedWord")}
                      </span>
                    )}
                  </div>
                  <VerifiedSwitch
                    on={!!l.verified}
                    label={t("verifiedToggle")}
                    onToggle={() => setListingVerified(l.id, !l.verified)}
                  />
                </article>
              ))}
            </div>
          </>
        )}
      </section>

      {/* Waitlist */}
      <section className="mt-6 rounded-3xl border border-line bg-white p-6">
        <h2 className="font-display text-2xl font-semibold text-pine">
          {t("waitlistTitle")} · {state.waitlist.length}
        </h2>
        {state.waitlist.length === 0 ? (
          <p className="mt-3 text-sm text-muted">{t("noWaitlist")}</p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {state.waitlist.map((w) => {
              const match = items.find((i) => matchesWaitlist(i, w));
              return (
                <article key={w.id} className="rounded-2xl border border-line bg-stone p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-pine">{w.name}</p>
                      <p className="mt-0.5 text-sm text-muted">
                        {w.area} · {w.type === "seat" ? t("seatWord") : t("roomWord")} · {t("budgetWord")} {taka(w.budget)}
                      </p>
                      <p className="mt-0.5 text-sm text-muted">{w.phone} · {w.date}</p>
                    </div>
                    <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${match ? "bg-mist text-pine" : "bg-[#F7ECD2] text-[#7A5A12]"}`}>
                      {match ? `✓ ${t("matchFound")}` : t("noMatchYet")}
                    </span>
                  </div>
                  {match && (
                    <p className="mt-2 text-sm font-medium text-jade">
                      {match.title} · {taka(match.rent)}{t("perMonthShort")}
                    </p>
                  )}
                  <div className="mt-3 flex gap-2">
                    <a
                      href={`https://wa.me/${waNumber(w.phone)}?text=${encodeURIComponent(
                        match
                          ? lang === "bn"
                            ? `আসসালামু আলাইকুম ${w.name}, আপনার সিট অ্যালার্টের সাথে মিলে যাওয়া একটি সিট খালি হয়েছে: ${match.title}, ${match.area}, ভাড়া ${taka(match.rent)}/মাস। আগ্রহী হলে জানাবেন। — VaraKhata`
                            : `Assalamu alaikum ${w.name}, a seat matching your alert is available: ${match.title}, ${match.area}, rent ${taka(match.rent)}/month. Let us know if you are interested. — VaraKhata`
                          : lang === "bn"
                            ? `আসসালামু আলাইকুম ${w.name}, VaraKhata সিট অ্যালার্টে আপনার অনুরোধ আছে। মিলে যাওয়া সিট খালি হলেই জানাব।`
                            : `Assalamu alaikum ${w.name}, your VaraKhata seat alert is saved. We will let you know when a matching seat opens.`,
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-full bg-jade px-4 py-2 text-sm font-semibold text-white transition hover:bg-pine"
                    >
                      {t("contactWhatsApp")}
                    </a>
                    <button
                      type="button"
                      className="rounded-full px-3 py-2 text-xs font-semibold text-muted transition hover:text-[#93302A]"
                      onClick={() => deleteWaitlist(w.id)}
                    >
                      {t("remove")}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
