"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import Logo from "@/components/Logo";
import { Field, Modal, btnGhost, btnPrimary, inputCls } from "@/components/ui";
import { feedItems, type FeedItem } from "@/lib/feed";
import { LangToggle, useLang } from "@/lib/i18n";
import {
  taka,
  useStore,
  type Gender,
  type ListingType,
  type RoommateProfile,
  type SleepSchedule,
  type WaitlistEntry,
} from "@/lib/store";
import { waNumber } from "@/lib/whatsapp";

const selectCls = inputCls;

/** A roommate candidate: a full roommate profile, or a basic waitlist entry. */
interface Candidate {
  key: string;
  name: string;
  phone: string;
  batch?: string;
  department?: string;
  budget: number;
  area: string;
  smoking?: boolean;
  sleep?: SleepSchedule;
  gender: Gender;
}

const norm = (s?: string) => (s ?? "").trim().toLowerCase();
const phoneKey = (s: string) => s.replace(/\D/g, "");

/** Match score out of 100: area 30, budget 25, gender 20, smoking 10,
 *  sleep 10, department 5, batch 5 (capped at 100). */
function matchScore(mine: Candidate, other: Candidate): number {
  let score = 0;
  if (norm(mine.area) && norm(mine.area) === norm(other.area)) score += 30;
  if (mine.budget > 0 && other.budget > 0) {
    const diff = Math.abs(mine.budget - other.budget) / Math.max(mine.budget, other.budget);
    if (diff <= 0.2) score += 25;
    else if (diff <= 0.4) score += 12;
  }
  if (mine.gender === other.gender) score += 20;
  if (other.smoking !== undefined && mine.smoking === other.smoking) score += 10;
  if (other.sleep !== undefined) {
    if (mine.sleep === other.sleep) score += 10;
    else if (mine.sleep === "flexible" || other.sleep === "flexible") score += 6;
  }
  if (norm(mine.department) && norm(mine.department) === norm(other.department)) score += 5;
  if (norm(mine.batch) && norm(mine.batch) === norm(other.batch)) score += 5;
  return Math.min(100, score);
}

export default function ToletPage() {
  const {
    state, addLead, submitListing, addWaitlist,
    addRoommate, reportListing, createHold,
  } = useStore();
  const { lang, t } = useLang();

  const [area, setArea] = useState("all");
  const [type, setType] = useState<"all" | ListingType>("all");
  const [gender, setGender] = useState<"all" | Gender>("all");
  const [maxRent, setMaxRent] = useState("");

  const [interestFor, setInterestFor] = useState<FeedItem | null>(null);
  const [interestName, setInterestName] = useState("");
  const [interestPhone, setInterestPhone] = useState("");
  const [interestSent, setInterestSent] = useState(false);

  const [showPost, setShowPost] = useState(false);
  const [post, setPost] = useState({
    posterName: "", phone: "", area: "", type: "seat" as ListingType,
    gender: "male" as Gender, rent: "", utility: "0", advanceMonths: "1",
    availableDate: new Date().toISOString().slice(0, 10), details: "",
  });
  const [postSent, setPostSent] = useState(false);

  const [wait, setWait] = useState({
    name: "", phone: "", area: "", budget: "",
    type: "seat" as ListingType, gender: "any" as Gender,
  });
  const [waitSent, setWaitSent] = useState(false);

  const [holdFor, setHoldFor] = useState<FeedItem | null>(null);
  const [holdName, setHoldName] = useState("");
  const [holdPhone, setHoldPhone] = useState("");
  const [holdToken, setHoldToken] = useState("");
  const [holdResult, setHoldResult] = useState<"done" | "already" | null>(null);

  const [reportFor, setReportFor] = useState<FeedItem | null>(null);
  const [reportReason, setReportReason] = useState("");
  const [reportName, setReportName] = useState("");
  const [reportPhone, setReportPhone] = useState("");
  const [reportDone, setReportDone] = useState(false);

  const [rm, setRm] = useState({
    name: "", phone: "", batch: "", department: "", budget: "", area: "",
    gender: "male" as Gender, smoking: "no", sleep: "flexible" as SleepSchedule,
  });
  const [matches, setMatches] = useState<{ candidate: Candidate; score: number }[] | null>(null);

  // Live mode: feed/roommates/waitlist come from the public DB API;
  // demo mode uses the local store exactly as before.
  const [serverFeed, setServerFeed] = useState<null | {
    items: FeedItem[]; roommates: RoommateProfile[]; waitlist: WaitlistEntry[];
  }>(null);
  const refreshFeed = useCallback(async () => {
    try {
      const health = await fetch("/api/health").then((r) => r.json()).catch(() => null);
      if (health?.mode !== "live") return;
      const res = await fetch("/api/public/feed");
      if (res.ok) setServerFeed(await res.json());
    } catch { /* demo fallback */ }
  }, []);
  useEffect(() => { refreshFeed(); }, [refreshFeed]);
  const refreshSoon = () => window.setTimeout(refreshFeed, 700);

  const items = useMemo(
    () => serverFeed?.items ?? feedItems(state),
    [serverFeed, state],
  );
  const areas = useMemo(
    () => [...new Set(items.map((i) => i.area))].sort(),
    [items],
  );
  const filtered = items.filter(
    (i) =>
      (area === "all" || i.area === area) &&
      (type === "all" || i.type === type) &&
      (gender === "all" || i.gender === "any" || i.gender === gender) &&
      (!maxRent || i.rent <= Number(maxRent)),
  );

  const genderLabel = (g: Gender) =>
    g === "male" ? t("male") : g === "female" ? t("female") : t("anyone");

  const waText = (i: FeedItem) =>
    lang === "bn"
      ? `আসসালামু আলাইকুম, VaraKhata টু-লেট ফিডে আপনার বিজ্ঞাপনটি দেখলাম: ${i.title}, ${i.area}, ভাড়া ${taka(i.rent)}/মাস। সিটটি কি এখনো খালি আছে?`
      : `Assalamu alaikum, I saw your listing on the VaraKhata To-Let feed: ${i.title}, ${i.area}, rent ${taka(i.rent)}/month. Is it still available?`;

  const sleepLabel = (s: SleepSchedule) =>
    s === "early" ? t("sleepEarly") : s === "late" ? t("sleepLate") : t("sleepFlexible");

  const openHold = (i: FeedItem) => {
    setHoldFor(i);
    setHoldToken(String(Math.min(1000, i.rent)));
    setHoldResult(null);
  };

  const openReport = (i: FeedItem) => {
    setReportFor(i);
    setReportReason("");
    setReportDone(false);
  };

  const submitRoommate = () => {
    if (!rm.name.trim() || !rm.phone.trim() || !rm.area.trim() || !rm.budget) return;
    const mine: Candidate = {
      key: "me",
      name: rm.name.trim(),
      phone: rm.phone.trim(),
      batch: rm.batch.trim() || undefined,
      department: rm.department.trim() || undefined,
      budget: Number(rm.budget),
      area: rm.area.trim(),
      smoking: rm.smoking === "yes",
      sleep: rm.sleep,
      gender: rm.gender,
    };
    addRoommate({
      name: mine.name,
      phone: mine.phone,
      batch: rm.batch.trim(),
      department: rm.department.trim(),
      budget: mine.budget,
      area: mine.area,
      smoking: mine.smoking ?? false,
      sleep: rm.sleep,
      gender: rm.gender,
    });
    // Candidates: roommate profiles first (richer), then waitlist entries
    // as basic profiles; dedupe and exclude self by phone + name.
    const seen = new Set<string>();
    const candidates: Candidate[] = [];
    const push = (c: Candidate) => {
      const id = `${phoneKey(c.phone)}|${norm(c.name)}`;
      if (id === `${phoneKey(mine.phone)}|${norm(mine.name)}` || seen.has(id)) return;
      seen.add(id);
      candidates.push(c);
    };
    for (const r of serverFeed?.roommates ?? state.roommates ?? []) {
      push({
        key: `rm-${r.id}`, name: r.name, phone: r.phone, batch: r.batch,
        department: r.department, budget: r.budget, area: r.area,
        smoking: r.smoking, sleep: r.sleep, gender: r.gender,
      });
    }
    for (const w of serverFeed?.waitlist ?? state.waitlist ?? []) {
      push({
        key: `wait-${w.id}`, name: w.name, phone: w.phone,
        budget: w.budget, area: w.area, gender: w.gender,
      });
    }
    setMatches(
      candidates
        .map((candidate) => ({ candidate, score: matchScore(mine, candidate) }))
        .filter((m) => m.score >= 40)
        .sort((a, b) => b.score - a.score)
        .slice(0, 6),
    );
  };

  const roommateWaText = (c: Candidate) =>
    lang === "bn"
      ? `আসসালামু আলাইকুম, আমি ${rm.name.trim()}। VaraKhata-তে রুমমেট খুঁজছিলাম — ${c.area} এলাকায় আপনার প্রোফাইলটি মিলেছে। একসঙ্গে সিট/রুম নেওয়ার ব্যাপারে কথা বলা যাবে?`
      : `Assalamu alaikum, I am ${rm.name.trim()}. I was looking for a roommate on VaraKhata and your profile in ${c.area} matched mine. Can we talk about sharing a seat/room?`;

  return (
    <main id="main" className="min-h-screen bg-ground text-ink">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo markClassName="h-9 w-9" />
        <div className="flex items-center gap-3">
          <LangToggle />
          <Link
            href="/dashboard"
            className="vk-btn vk-btn-ghost vk-btn-sm"
          >
            {t("openDashboard")}
          </Link>
        </div>
      </header>

      <section className="mx-auto w-full max-w-6xl px-5 pb-16 sm:px-8">
        <p className="vk-eyebrow">
          {t("tolet")}
        </p>
        <h1 className="mt-3 vk-h-page sm:text-5xl">
          {t("toletTitle")}
        </h1>
        <p className="mt-3 max-w-2xl text-muted">{t("toletNote")}</p>

        {/* Filters */}
        <div className="mt-8 grid grid-cols-2 gap-3 vk-card p-4 sm:p-5 lg:grid-cols-4">
          <Field label={t("area")}>
            <select className={selectCls} value={area} onChange={(e) => setArea(e.target.value)}>
              <option value="all">{t("allAreas")}</option>
              {areas.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </Field>
          <Field label={t("listingType")}>
            <select className={selectCls} value={type} onChange={(e) => setType(e.target.value as typeof type)}>
              <option value="all">{t("all")}</option>
              <option value="seat">{t("seatWord")}</option>
              <option value="room">{t("roomWord")}</option>
            </select>
          </Field>
          <Field label={t("forWhom")}>
            <select className={selectCls} value={gender} onChange={(e) => setGender(e.target.value as typeof gender)}>
              <option value="all">{t("all")}</option>
              <option value="male">{t("male")}</option>
              <option value="female">{t("female")}</option>
            </select>
          </Field>
          <Field label={t("maxRent")}>
            <input
              className={inputCls}
              inputMode="numeric"
              placeholder={t("anyBudget")}
              value={maxRent}
              onChange={(e) => setMaxRent(e.target.value.replace(/\D/g, ""))}
            />
          </Field>
        </div>

        <p className="mt-5 text-sm font-medium text-muted">
          {filtered.length} {t("listingsFound")}
        </p>

        {filtered.length === 0 ? (
          <p className="mt-4 vk-empty">
            {t("noListings")}
          </p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((i) => (
              <article key={i.id} className="flex flex-col vk-card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-pine">{i.title}</h3>
                    <p className="mt-0.5 text-sm text-muted">
                      {i.area} · {i.type === "seat" ? t("seatWord") : t("roomWord")} · {genderLabel(i.gender)}
                    </p>
                    {(i.verified || i.held) && (
                      <p className="mt-2 flex flex-wrap gap-1.5">
                        {i.verified && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-mist px-2.5 py-0.5 text-xs font-semibold text-pine">
                            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-jade" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M3 8.5 6.5 12 13 4" />
                            </svg>
                            {t("verifiedWord")}
                          </span>
                        )}
                        {i.held && (
                          <span className="rounded-full bg-warnwash px-2.5 py-0.5 text-xs font-semibold text-warnink">
                            {t("heldWord")}
                          </span>
                        )}
                      </p>
                    )}
                  </div>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${i.availableNow ? "bg-mist text-pine" : "bg-warnwash text-warnink"}`}>
                    {i.availableNow ? t("availableNow") : `${t("availableFrom")} ${i.availableLabel}`}
                  </span>
                </div>
                <p className="mt-4 vk-h-section text-3xl">
                  {taka(i.rent)}
                  <span className="text-base font-normal text-muted">{t("perMonthShort")}</span>
                </p>
                <p className="mt-1 text-sm text-muted">
                  {i.utilityMeter
                    ? `${t("utilityWord")}: ${t("utilityMeter")}`
                    : i.utility > 0
                      ? `+ ${t("utilityWord")} ${taka(i.utility)}`
                      : t("utilityIncludedShort")}
                  {" · "}
                  {i.advanceMonths > 0
                    ? `${i.advanceMonths} ${t("monthsWord")} ${t("advanceMonthsShort")}`
                    : t("noAdvanceShort")}
                </p>
                {i.details && <p className="mt-3 text-sm leading-relaxed text-muted">{i.details}</p>}
                <div className="flex-1" />
                <p className="mt-3 text-xs text-muted">{i.contactName}</p>
                <div className="mt-4 flex gap-2">
                  {i.contactPhone && (
                    <a
                      href={`https://wa.me/${waNumber(i.contactPhone)}?text=${encodeURIComponent(waText(i))}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex-1 vk-btn vk-btn-jade vk-btn-sm"
                    >
                      {t("contactWhatsApp")}
                    </a>
                  )}
                  <button
                    type="button"
                    className="flex-1 vk-btn vk-btn-ghost vk-btn-sm"
                    onClick={() => { setInterestFor(i); setInterestSent(false); }}
                  >
                    {t("interested")}
                  </button>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={i.held}
                    className={`flex-1 rounded-full px-4 py-2.5 text-sm font-semibold transition ${
                      i.held
                        ? "cursor-not-allowed bg-warnwash text-warnink opacity-80"
                        : "bg-pine text-white hover:bg-jade"
                    }`}
                    onClick={() => openHold(i)}
                  >
                    {i.held ? t("heldWord") : t("holdSeat")}
                  </button>
                  <button
                    type="button"
                    className="rounded-full px-3 py-2.5 text-xs font-medium text-muted underline-offset-4 transition hover:text-pine hover:underline"
                    onClick={() => openReport(i)}
                  >
                    {t("reportListing")}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Post + waitlist */}
        <div className="mt-10 grid gap-4 lg:grid-cols-2">
          <section className="vk-card p-6">
            <h2 className="vk-h-section">{t("postListing")}</h2>
            <p className="mt-1 text-sm text-muted">{t("postListingNote")}</p>
            {postSent ? (
              <p className="mt-4 vk-panel-mist px-4 py-3 text-sm font-medium text-pine">{t("listingSubmitted")}</p>
            ) : !showPost ? (
              <button type="button" className={`${btnPrimary} mt-4`} onClick={() => setShowPost(true)}>
                {t("postListing")}
              </button>
            ) : (
              <form
                className="mt-4 grid grid-cols-2 gap-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!post.posterName.trim() || !post.phone.trim() || !post.area.trim() || !post.rent) return;
                  submitListing({
                    posterName: post.posterName.trim(),
                    phone: post.phone.trim(),
                    area: post.area.trim(),
                    type: post.type,
                    gender: post.gender,
                    rent: Number(post.rent),
                    utility: Number(post.utility || 0),
                    advanceMonths: Number(post.advanceMonths),
                    availableDate: post.availableDate,
                    details: post.details.trim() || undefined,
                  });
                  setPostSent(true);
                  refreshSoon();
                }}
              >
                <Field label={t("posterName")}>
                  <input className={inputCls} value={post.posterName} onChange={(e) => setPost({ ...post, posterName: e.target.value })} required />
                </Field>
                <Field label={t("phoneReq")}>
                  <input className={inputCls} inputMode="tel" placeholder="017..." value={post.phone} onChange={(e) => setPost({ ...post, phone: e.target.value })} required />
                </Field>
                <Field label={t("areaReq")}>
                  <input className={inputCls} placeholder="Dattapara" value={post.area} onChange={(e) => setPost({ ...post, area: e.target.value })} required />
                </Field>
                <Field label={t("listingType")}>
                  <select className={selectCls} value={post.type} onChange={(e) => setPost({ ...post, type: e.target.value as ListingType })}>
                    <option value="seat">{t("seatWord")}</option>
                    <option value="room">{t("roomWord")}</option>
                  </select>
                </Field>
                <Field label={t("forWhom")}>
                  <select className={selectCls} value={post.gender} onChange={(e) => setPost({ ...post, gender: e.target.value as Gender })}>
                    <option value="male">{t("male")}</option>
                    <option value="female">{t("female")}</option>
                    <option value="any">{t("anyone")}</option>
                  </select>
                </Field>
                <Field label={t("rentTaka")}>
                  <input className={inputCls} inputMode="numeric" value={post.rent} onChange={(e) => setPost({ ...post, rent: e.target.value.replace(/\D/g, "") })} required />
                </Field>
                <Field label={t("utilityTaka")}>
                  <input className={inputCls} inputMode="numeric" value={post.utility} onChange={(e) => setPost({ ...post, utility: e.target.value.replace(/\D/g, "") })} />
                </Field>
                <Field label={t("advanceMonths")}>
                  <select className={selectCls} value={post.advanceMonths} onChange={(e) => setPost({ ...post, advanceMonths: e.target.value })}>
                    <option value="0">{t("noAdvance")}</option>
                    <option value="1">{t("oneMonth")}</option>
                    <option value="2">{t("twoMonths")}</option>
                  </select>
                </Field>
                <Field label={t("availableDate")}>
                  <input type="date" className={inputCls} value={post.availableDate} onChange={(e) => setPost({ ...post, availableDate: e.target.value })} />
                </Field>
                <div className="col-span-2">
                  <Field label={t("detailsOptional")}>
                    <textarea className={`${inputCls} min-h-16`} value={post.details} onChange={(e) => setPost({ ...post, details: e.target.value })} />
                  </Field>
                </div>
                <div className="col-span-2 flex gap-2">
                  <button type="submit" className={`${btnPrimary} flex-1`}>{t("submitListing")}</button>
                  <button type="button" className={btnGhost} onClick={() => setShowPost(false)}>{t("cancel")}</button>
                </div>
              </form>
            )}
          </section>

          <section className="rounded-card bg-pine p-6 text-white">
            <h2 className="font-display text-2xl font-semibold">{t("seatAlert")}</h2>
            <p className="mt-1 text-sm text-white/70">{t("seatAlertNote")}</p>
            {waitSent ? (
              <p className="mt-4 rounded-2xl bg-white/10 px-4 py-3 text-sm font-medium">{t("waitlistDone")}</p>
            ) : (
              <form
                className="mt-4 grid grid-cols-2 gap-3 [&_span]:text-white/70"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!wait.name.trim() || !wait.phone.trim() || !wait.area.trim() || !wait.budget) return;
                  addWaitlist({
                    name: wait.name.trim(), phone: wait.phone.trim(),
                    area: wait.area.trim(), budget: Number(wait.budget),
                    type: wait.type, gender: wait.gender,
                  });
                  setWaitSent(true);
                  refreshSoon();
                }}
              >
                <Field label={t("yourName")}>
                  <input className={inputCls} value={wait.name} onChange={(e) => setWait({ ...wait, name: e.target.value })} required />
                </Field>
                <Field label={t("phoneReq")}>
                  <input className={inputCls} inputMode="tel" placeholder="017..." value={wait.phone} onChange={(e) => setWait({ ...wait, phone: e.target.value })} required />
                </Field>
                <Field label={t("areaReq")}>
                  <input className={inputCls} placeholder="Dattapara" value={wait.area} onChange={(e) => setWait({ ...wait, area: e.target.value })} required />
                </Field>
                <Field label={t("budgetTaka")}>
                  <input className={inputCls} inputMode="numeric" value={wait.budget} onChange={(e) => setWait({ ...wait, budget: e.target.value.replace(/\D/g, "") })} required />
                </Field>
                <Field label={t("listingType")}>
                  <select className={selectCls} value={wait.type} onChange={(e) => setWait({ ...wait, type: e.target.value as ListingType })}>
                    <option value="seat">{t("seatWord")}</option>
                    <option value="room">{t("roomWord")}</option>
                  </select>
                </Field>
                <Field label={t("forWhom")}>
                  <select className={selectCls} value={wait.gender} onChange={(e) => setWait({ ...wait, gender: e.target.value as Gender })}>
                    <option value="any">{t("anyone")}</option>
                    <option value="male">{t("male")}</option>
                    <option value="female">{t("female")}</option>
                  </select>
                </Field>
                <button type="submit" className="col-span-2 rounded-full bg-mint px-5 py-2.5 text-sm font-semibold text-pine transition hover:bg-white">
                  {t("joinWaitlist")}
                </button>
              </form>
            )}
          </section>
        </div>

        {/* Roommate matching */}
        <section className="mt-4 vk-card p-6">
          <h2 className="vk-h-section">{t("roommateTitle")}</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted">{t("roommateNote")}</p>
          <form
            className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3"
            onSubmit={(e) => { e.preventDefault(); submitRoommate(); }}
          >
            <Field label={t("yourName")}>
              <input className={inputCls} value={rm.name} onChange={(e) => setRm({ ...rm, name: e.target.value })} required />
            </Field>
            <Field label={t("phoneReq")}>
              <input className={inputCls} inputMode="tel" placeholder="017..." value={rm.phone} onChange={(e) => setRm({ ...rm, phone: e.target.value })} required />
            </Field>
            <Field label={t("areaReq")}>
              <input className={inputCls} placeholder="Dattapara" value={rm.area} onChange={(e) => setRm({ ...rm, area: e.target.value })} required />
            </Field>
            <Field label={t("budgetTaka")}>
              <input className={inputCls} inputMode="numeric" value={rm.budget} onChange={(e) => setRm({ ...rm, budget: e.target.value.replace(/\D/g, "") })} required />
            </Field>
            <Field label={t("batchWord")}>
              <input className={inputCls} placeholder="42" value={rm.batch} onChange={(e) => setRm({ ...rm, batch: e.target.value })} />
            </Field>
            <Field label={t("departmentWord")}>
              <input className={inputCls} placeholder="Software Engineering" value={rm.department} onChange={(e) => setRm({ ...rm, department: e.target.value })} />
            </Field>
            <Field label={t("forWhom")}>
              <select className={selectCls} value={rm.gender} onChange={(e) => setRm({ ...rm, gender: e.target.value as Gender })}>
                <option value="male">{t("male")}</option>
                <option value="female">{t("female")}</option>
              </select>
            </Field>
            <Field label={t("smokingWord")}>
              <select className={selectCls} value={rm.smoking} onChange={(e) => setRm({ ...rm, smoking: e.target.value })}>
                <option value="no">{t("nonSmoking")}</option>
                <option value="yes">{t("smoker")}</option>
              </select>
            </Field>
            <Field label={t("sleepWord")}>
              <select className={selectCls} value={rm.sleep} onChange={(e) => setRm({ ...rm, sleep: e.target.value as SleepSchedule })}>
                <option value="early">{t("sleepEarly")}</option>
                <option value="late">{t("sleepLate")}</option>
                <option value="flexible">{t("sleepFlexible")}</option>
              </select>
            </Field>
            <button type="submit" className={`${btnPrimary} col-span-2 sm:col-span-3`}>
              {t("findMatches")}
            </button>
          </form>

          {matches !== null && (
            <div className="mt-6">
              <h3 className="vk-h-sub text-lg">{t("yourMatches")}</h3>
              {matches.length === 0 ? (
                <p className="mt-3 vk-panel-mist px-4 py-3 text-sm font-medium text-pine">{t("noMatches")}</p>
              ) : (
                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {matches.map(({ candidate: c, score }) => (
                    <article key={c.key} className="flex flex-col vk-panel border border-line p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h4 className="font-semibold text-pine">{c.name}</h4>
                          {(c.batch || c.department) && (
                            <p className="mt-0.5 text-sm text-muted">
                              {[c.batch && `${t("batchWord")} ${c.batch}`, c.department]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          )}
                        </div>
                        <span className="shrink-0 rounded-full bg-mint px-3 py-1 text-xs font-bold text-pine">
                          {score}% {t("matchWord")}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-muted">
                        {c.area} · {t("budgetWord")} {taka(c.budget)}{t("perMonthShort")} · {genderLabel(c.gender)}
                      </p>
                      {(c.smoking !== undefined || c.sleep) && (
                        <p className="mt-2 flex flex-wrap gap-1.5">
                          {c.smoking !== undefined && (
                            <span className="rounded-full bg-mist px-2.5 py-0.5 text-xs font-medium text-pine">
                              {c.smoking ? t("smoker") : t("nonSmoking")}
                            </span>
                          )}
                          {c.sleep && (
                            <span className="rounded-full bg-mist px-2.5 py-0.5 text-xs font-medium text-pine">
                              {sleepLabel(c.sleep)}
                            </span>
                          )}
                        </p>
                      )}
                      <div className="flex-1" />
                      <a
                        href={`https://wa.me/${waNumber(c.phone)}?text=${encodeURIComponent(roommateWaText(c))}`}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-4 vk-btn vk-btn-jade vk-btn-sm"
                      >
                        {t("contactWhatsApp")}
                      </a>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        <p className="mt-10 border-t border-line pt-4 text-xs text-muted">{t("localMode")}</p>
      </section>

      {interestFor && (
        <Modal title={t("interestedTitle")} onClose={() => setInterestFor(null)}>
          <p className="text-sm font-semibold text-pine">{interestFor.title} · {interestFor.area}</p>
          <p className="mt-1 text-sm text-muted">
            {taka(interestFor.rent)}{t("perMonthShort")} · {t("availableFrom")}: {interestFor.availableLabel}
          </p>
          {interestSent ? (
            <>
              <p className="mt-4 vk-panel-mist px-4 py-3 text-sm font-medium text-pine">{t("interestSent")}</p>
              <button type="button" className={`${btnPrimary} mt-4 w-full`} onClick={() => setInterestFor(null)}>{t("done")}</button>
            </>
          ) : (
            <form
              className="mt-4 space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!interestName.trim() || !interestPhone.trim()) return;
                addLead({
                  listingTitle: `${interestFor.title} · ${interestFor.area}`,
                  listingId: interestFor.listingId,
                  seatId: interestFor.seatId,
                  name: interestName.trim(),
                  phone: interestPhone.trim(),
                });
                setInterestSent(true);
                refreshSoon();
              }}
            >
              <p className="text-sm text-muted">{t("interestedNote")}</p>
              <Field label={t("yourName")}>
                <input className={inputCls} value={interestName} onChange={(e) => setInterestName(e.target.value)} required />
              </Field>
              <Field label={t("phoneReq")}>
                <input className={inputCls} inputMode="tel" placeholder="017..." value={interestPhone} onChange={(e) => setInterestPhone(e.target.value)} required />
              </Field>
              <button type="submit" className={`${btnPrimary} w-full`}>{t("sendInterest")}</button>
            </form>
          )}
        </Modal>
      )}

      {holdFor && (
        <Modal title={t("holdTitle")} onClose={() => setHoldFor(null)}>
          <p className="text-sm font-semibold text-pine">{holdFor.title} · {holdFor.area}</p>
          <p className="mt-1 text-sm text-muted">
            {taka(holdFor.rent)}{t("perMonthShort")} · {t("availableFrom")}: {holdFor.availableLabel}
          </p>
          {holdResult ? (
            <>
              <p className={`mt-4 rounded-2xl px-4 py-3 text-sm font-medium ${holdResult === "done" ? "bg-mist text-pine" : "bg-warnwash text-warnink"}`}>
                {holdResult === "done" ? t("holdDone") : t("alreadyHeld")}
              </p>
              <button type="button" className={`${btnPrimary} mt-4 w-full`} onClick={() => setHoldFor(null)}>{t("done")}</button>
            </>
          ) : (
            <form
              className="mt-4 space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!holdName.trim() || !holdPhone.trim() || !Number(holdToken)) return;
                const ok = createHold({
                  feedItemId: holdFor.id,
                  listingId: holdFor.listingId,
                  seatId: holdFor.seatId,
                  title: `${holdFor.title} · ${holdFor.area}`,
                  name: holdName.trim(),
                  phone: holdPhone.trim(),
                  tokenAmount: Number(holdToken),
                });
                setHoldResult(ok ? "done" : "already");
                refreshSoon();
              }}
            >
              <p className="text-sm text-muted">{t("holdNote")}</p>
              <Field label={t("yourName")}>
                <input className={inputCls} value={holdName} onChange={(e) => setHoldName(e.target.value)} required />
              </Field>
              <Field label={t("phoneReq")}>
                <input className={inputCls} inputMode="tel" placeholder="017..." value={holdPhone} onChange={(e) => setHoldPhone(e.target.value)} required />
              </Field>
              <Field label={t("tokenAmount")}>
                <input className={inputCls} inputMode="numeric" value={holdToken} onChange={(e) => setHoldToken(e.target.value.replace(/\D/g, ""))} required />
              </Field>
              <button type="submit" className={`${btnPrimary} w-full`}>{t("confirmHold")}</button>
            </form>
          )}
        </Modal>
      )}

      {reportFor && (
        <Modal title={t("reportTitle")} onClose={() => setReportFor(null)}>
          <p className="text-sm font-semibold text-pine">{reportFor.title} · {reportFor.area}</p>
          <p className="mt-1 text-sm text-muted">
            {taka(reportFor.rent)}{t("perMonthShort")} · {reportFor.contactName}
          </p>
          {reportDone ? (
            <>
              <p className="mt-4 vk-panel-mist px-4 py-3 text-sm font-medium text-pine">{t("reportSent")}</p>
              <button type="button" className={`${btnPrimary} mt-4 w-full`} onClick={() => setReportFor(null)}>{t("done")}</button>
            </>
          ) : (
            <form
              className="mt-4 space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!reportReason.trim()) return;
                reportListing({
                  feedItemId: reportFor.id,
                  listingId: reportFor.listingId,
                  seatId: reportFor.seatId,
                  title: `${reportFor.title} · ${reportFor.area}`,
                  reason: reportReason.trim(),
                  reporterName: reportName.trim() || undefined,
                  reporterPhone: reportPhone.trim() || undefined,
                });
                setReportDone(true);
                refreshSoon();
              }}
            >
              <Field label={t("reportReason")}>
                <textarea
                  className={`${inputCls} min-h-20`}
                  placeholder={t("reportPlaceholder")}
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  required
                />
              </Field>
              <Field label={t("yourName").replace(" *", "")}>
                <input className={inputCls} value={reportName} onChange={(e) => setReportName(e.target.value)} />
              </Field>
              <Field label={t("phoneReq").replace(" *", "")}>
                <input className={inputCls} inputMode="tel" placeholder="017..." value={reportPhone} onChange={(e) => setReportPhone(e.target.value)} />
              </Field>
              <button type="submit" className={`${btnPrimary} w-full`}>{t("submitReport")}</button>
            </form>
          )}
        </Modal>
      )}
    </main>
  );
}
