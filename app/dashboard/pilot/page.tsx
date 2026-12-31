"use client";

/**
 * Manager Pilot Kit — everything a manager needs to launch VaraKhata
 * in a real building: a printable A4 poster per building (big code +
 * QR to the resident building page), a quick-start checklist, and
 * ready WhatsApp message templates in Bangla + English.
 */

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Logo from "@/components/Logo";
import { btnGhost, btnPrimary } from "@/components/ui";
import { useLang } from "@/lib/i18n";
import { useStore } from "@/lib/store";

const SITE = "varakhata.vercel.app";
const CHECK_KEY = "varakhata-pilot-checklist-v1";

function CopyButton({ text, label, doneLabel }: { text: string; label: string; doneLabel: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={btnGhost}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch { /* clipboard unavailable */ }
      }}
    >
      {copied ? `✓ ${doneLabel}` : label}
    </button>
  );
}

export default function PilotKitPage() {
  const { state } = useStore();
  const { lang } = useLang();
  const bn = lang === "bn";
  const [buildingId, setBuildingId] = useState<string>("");
  const [qr, setQr] = useState<string>("");
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  // Deep link from building cards: /dashboard/pilot?building=<id>
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("building");
    if (id && state.buildings.some((b) => b.id === id)) setBuildingId(id);
    try {
      setChecked(JSON.parse(localStorage.getItem(CHECK_KEY) ?? "{}"));
    } catch { /* fresh checklist */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const building =
    state.buildings.find((b) => b.id === buildingId) ?? state.buildings[0];
  const code = building?.joinCode ?? "FAISAL01";
  const buildingUrl = `https://${SITE}/building/${code}`;

  useEffect(() => {
    let live = true;
    // Lazy-load qrcode so it stays out of the pilot page's first bundle.
    import("qrcode")
      .then(({ default: QRCode }) =>
        QRCode.toDataURL(buildingUrl, {
          width: 640,
          margin: 1,
          color: { dark: "#0C2B26", light: "#FFFFFF" },
        }),
      )
      .then((url) => { if (live) setQr(url); })
      .catch(() => setQr(""));
    return () => { live = false; };
  }, [buildingUrl]);

  const toggleCheck = (id: string) => {
    setChecked((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try { localStorage.setItem(CHECK_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  };

  const month = new Date().toISOString().slice(0, 7);
  const autoDone: Record<string, boolean> = {
    building: state.buildings.length > 0,
    residents: state.tenants.length > 0,
    approve: state.invites.some((i) => i.status === "used") || state.tenants.length > 0,
    bills: state.bills.some((b) => b.month === month),
    collect: state.payments.some((p) => p.status === "approved"),
  };

  const steps: { id: string; href: string; en: string; bn: string; hintEn: string; hintBn: string }[] = [
    { id: "building", href: "/dashboard/buildings", en: "Add your building, floors, rooms and seats", bn: "বিল্ডিং, তলা, রুম আর সিট যোগ করুন", hintEn: "Each building gets its own code from your name.", hintBn: "প্রতিটা বিল্ডিংয়ের কোড তৈরি হবে আপনার নামে।" },
    { id: "poster", href: "#poster-print", en: "Print the poster and put it at the gate / stairs", bn: "পোস্টার প্রিন্ট করে গেটে / সিঁড়িতে লাগান", hintEn: "Residents scan the QR or type the code — no login.", hintBn: "বাসিন্দারা QR স্ক্যান করবেন বা কোড লিখবেন — লগইন লাগবে না।" },
    { id: "share", href: "#templates", en: "Send the building code on WhatsApp", bn: "WhatsApp-এ বিল্ডিং কোড পাঠিয়ে দিন", hintEn: "Ready message below — copy and send.", hintBn: "নিচে তৈরি বার্তা আছে — কপি করে পাঠান।" },
    { id: "approve", href: "/dashboard/tenants", en: "Approve residents who join", bn: "যোগ দেওয়া বাসিন্দাদের অনুমোদন করুন", hintEn: "They pick their room/seat and fill their own info.", hintBn: "তারা নিজের রুম-সিট বেছে নিজের তথ্যই দেবেন।" },
    { id: "bills", href: "/dashboard/collections", en: "Generate this month's bills", bn: "এ মাসের বিল তৈরি করুন", hintEn: "One tap — every occupied seat gets a bill.", hintBn: "এক ট্যাপেই সব ভরা সিটের বিল তৈরি।" },
    { id: "collect", href: "/dashboard/collections", en: "Collect rent and approve TrxIDs", bn: "ভাড়া সংগ্রহ করুন, TrxID অনুমোদন করুন", hintEn: "Residents pay to your bKash and submit the TrxID.", hintBn: "বাসিন্দারা আপনার bKash-এ পাঠিয়ে TrxID দেবেন।" },
  ];
  const doneCount = steps.filter((s) => checked[s.id] || autoDone[s.id]).length;

  const templates = useMemo(() => {
    const name = building?.name ?? "";
    const deadline = building?.deadlineDay ?? state.profile.defaultDeadlineDay;
    return [
      {
        id: "code",
        titleEn: "Share the building code",
        titleBn: "বিল্ডিং কোড পাঠান",
        en: `Assalamu alaikum. From now on, ${name} rent hisab is on VaraKhata. Go to ${SITE}, enter code ${code}, choose your room/seat and give your info. Later, the same code + your mobile number shows your bill. No login, no password. — ${state.profile.name}`,
        bn: `আসসালামু আলাইকুম। এখন থেকে ${name}-এর ভাড়ার হিসাব VaraKhata-তে হবে। ${SITE} ওয়েবসাইটে গিয়ে ${code} কোডটা লিখুন, নিজের রুম-সিট বেছে তথ্য দিন। পরে একই কোড আর আপনার মোবাইল নম্বর দিলেই বিল দেখতে পাবেন। লগইন বা পাসওয়ার্ড লাগবে না। — ${state.profile.name}`,
      },
      {
        id: "reminder",
        titleEn: "Rent reminder (before deadline)",
        titleBn: "ভাড়ার রিমাইন্ডার (শেষ তারিখের আগে)",
        en: `Assalamu alaikum. This month's rent for ${name} is due by the ${deadline}th. Please pay to bKash ${state.profile.bkashNumber} (send money) and submit the TrxID at ${SITE} with code ${code}. Thank you. — ${state.profile.name}`,
        bn: `আসসালামু আলাইকুম। ${name}-এর এ মাসের ভাড়া ${deadline} তারিখের মধ্যে দেওয়ার অনুরোধ রইল। bKash ${state.profile.bkashNumber} নম্বরে send money করে ${SITE}-এ ${code} কোড দিয়ে TrxID জমা দিন। ধন্যবাদ। — ${state.profile.name}`,
      },
      {
        id: "due",
        titleEn: "Due reminder (after deadline)",
        titleBn: "বকেয়ার রিমাইন্ডার (শেষ তারিখের পর)",
        en: `Assalamu alaikum. Your rent for ${name} is still due. Please clear it as soon as possible — bKash ${state.profile.bkashNumber}, then submit the TrxID at ${SITE} with code ${code}. If you already paid, please ignore this message. — ${state.profile.name}`,
        bn: `আসসালামু আলাইকুম। ${name}-এ আপনার ভাড়া এখনো বাকি আছে। যত দ্রুত সম্ভব পরিশোধ করুন — bKash ${state.profile.bkashNumber}, তারপর ${SITE}-এ ${code} কোড দিয়ে TrxID জমা দিন। ইতিমধ্যে দিয়ে থাকলে এই বার্তাটি উপেক্ষা করুন। — ${state.profile.name}`,
      },
    ];
  }, [building, code, state.profile]);

  if (!building) {
    return (
      <div className="vk-card p-8 text-center">
        <h1 className="vk-h-page">{bn ? "পাইলট কিট" : "Pilot Kit"}</h1>
        <p className="mt-2 text-sm text-muted">
          {bn ? "আগে একটা বিল্ডিং যোগ করুন, তারপর পোস্টার তৈরি হবে।" : "Add a building first, then your poster will be ready."}
        </p>
        <Link href="/dashboard/buildings" className={`${btnPrimary} mt-4 inline-flex`}>
          {bn ? "বিল্ডিং যোগ করুন" : "Add building"}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header>
        <p className="vk-eyebrow">{bn ? "ম্যানেজার পাইলট কিট" : "Manager Pilot Kit"}</p>
        <h1 className="vk-h-page mt-1">{bn ? "আসল বিল্ডিংয়ে চালু করুন" : "Launch in your real building"}</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          {bn
            ? "পোস্টার প্রিন্ট করে লাগান, কোডটা WhatsApp-এ পাঠান — বাসিন্দারা নিজেরাই যোগ দেবেন, লগইন ছাড়াই।"
            : "Print the poster, send the code on WhatsApp — residents join by themselves, with no login."}
        </p>
        {state.buildings.length > 1 && (
          <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label={bn ? "বিল্ডিং বেছে নিন" : "Choose building"}>
            {state.buildings.map((b) => (
              <button
                key={b.id}
                type="button"
                role="tab"
                aria-selected={b.id === building.id}
                onClick={() => setBuildingId(b.id)}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition active:scale-95 ${
                  b.id === building.id ? "bg-pine text-white" : "border border-line bg-white text-muted hover:text-pine"
                }`}
              >
                {b.name} · {b.joinCode ?? "—"}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* ---------- Printable A4 poster ---------- */}
      <section id="poster-print" className="vk-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="vk-h-section">{bn ? "বিল্ডিং পোস্টার (A4)" : "Building poster (A4)"}</h2>
            <p className="mt-0.5 text-sm text-muted">
              {bn ? "গেটে বা সিঁড়ির পাশে লাগানোর জন্য।" : "For the gate or beside the stairs."}
            </p>
          </div>
          <button type="button" className={btnPrimary} onClick={() => window.print()}>
            {bn ? "পোস্টার প্রিন্ট করুন" : "Print poster"}
          </button>
        </div>

        <div id="poster" className="mx-auto mt-5 max-w-xl overflow-hidden rounded-card border border-line bg-white text-center shadow-card">
          <div className="bg-pine px-6 py-6 text-white">
            <div className="flex justify-center"><Logo tone="dark" /></div>
            <p className="mt-3 font-display text-2xl font-bold">{building.name}</p>
            <p className="text-sm text-white/70">{building.area}</p>
          </div>
          <div className="px-6 py-6">
            <p className="font-bangla text-lg font-bold text-pine">ভাড়ার হিসাব এখন অনলাইনে</p>
            <p className="mt-1 text-sm text-muted">Your rent hisab is now online — no login needed</p>

            {qr ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qr} alt={`QR code for ${buildingUrl}`} className="mx-auto mt-5 h-52 w-52" />
            ) : (
              <div className="mx-auto mt-5 h-52 w-52 animate-pulse rounded-panel bg-mist" aria-hidden />
            )}
            <p className="mt-2 font-bangla text-sm font-semibold text-pine">QR স্ক্যান করুন — অথবা কোড লিখুন</p>
            <p className="text-xs text-muted">Scan the QR — or type the code</p>

            <p className="mt-4 font-display text-5xl font-bold tracking-[0.14em] text-pine">{code}</p>
            <p className="mt-2 text-base font-semibold text-jade">{SITE}</p>

            <ol className="mx-auto mt-6 max-w-sm space-y-2 text-left">
              {[
                ["ওয়েবসাইটে যান, কোডটা লিখুন", "Go to the website, enter the code"],
                ["নিজের রুম-সিট বেছে তথ্য দিন", "Choose your room/seat, give your info"],
                ["পরে কোড + মোবাইল নম্বরেই বিল দেখুন", "Later: code + mobile number shows your bill"],
              ].map(([bnText, enText], i) => (
                <li key={i} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-mint font-display text-sm font-bold text-pine">{i + 1}</span>
                  <span>
                    <span className="block font-bangla text-sm font-semibold text-ink">{bnText}</span>
                    <span className="block text-xs text-muted">{enText}</span>
                  </span>
                </li>
              ))}
            </ol>

            <p className="mt-6 border-t border-line pt-4 text-sm text-muted">
              <span className="font-bangla">ব্যবস্থাপক</span> / Manager:{" "}
              <span className="font-semibold text-pine">{state.profile.name}</span>
              {state.profile.phone ? <> · {state.profile.phone}</> : null}
            </p>
          </div>
        </div>
      </section>

      {/* ---------- Quick-start checklist ---------- */}
      <section className="vk-card p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline gap-3">
          <h2 className="vk-h-section flex-1">{bn ? "শুরু করার চেকলিস্ট" : "Quick-start checklist"}</h2>
          <span className="vk-pill vk-pill-ok">{doneCount}/{steps.length} {bn ? "হয়েছে" : "done"}</span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-mist" aria-hidden>
          <div className="h-full rounded-full bg-jade transition-all duration-500" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
        </div>
        <ul className="mt-4 divide-y divide-line">
          {steps.map((step, i) => {
            const done = Boolean(checked[step.id] || autoDone[step.id]);
            return (
              <li key={step.id} className="flex items-start gap-3 py-3">
                <button
                  type="button"
                  onClick={() => toggleCheck(step.id)}
                  aria-pressed={done}
                  aria-label={`${bn ? step.bn : step.en} — ${done ? (bn ? "হয়েছে" : "done") : (bn ? "বাকি" : "not done")}`}
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-sm font-bold transition active:scale-90 ${
                    done ? "border-jade bg-jade text-white" : "border-line bg-white text-transparent hover:border-jade"
                  }`}
                >
                  ✓
                </button>
                <div className="min-w-0 flex-1">
                  <p className={`text-sm font-semibold ${done ? "text-muted line-through" : "text-ink"}`}>
                    {i + 1}. {bn ? step.bn : step.en}
                  </p>
                  <p className="text-xs text-muted">{bn ? step.hintBn : step.hintEn}</p>
                </div>
                <Link href={step.href} className="shrink-0 text-sm font-semibold text-jade hover:underline">
                  {bn ? "খুলুন →" : "Open →"}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ---------- WhatsApp templates ---------- */}
      <section id="templates" className="vk-card p-5 sm:p-6">
        <h2 className="vk-h-section">{bn ? "WhatsApp বার্তা (তৈরি)" : "WhatsApp messages (ready to send)"}</h2>
        <p className="mt-0.5 text-sm text-muted">
          {bn ? "কোড, বিল্ডিং আর bKash নম্বর নিজে থেকেই বসানো আছে।" : "Code, building and bKash number are already filled in."}
        </p>
        <div className="mt-4 space-y-4">
          {templates.map((tpl) => (
            <article key={tpl.id} className="vk-panel border border-line p-4">
              <h3 className="vk-h-sub">{bn ? tpl.titleBn : tpl.titleEn}</h3>
              {(["bn", "en"] as const).map((l) => (
                <div key={l} className="mt-3">
                  <p className={`whitespace-pre-wrap rounded-panel bg-mist/70 p-3 text-sm leading-relaxed text-ink ${l === "bn" ? "font-bangla" : ""}`}>
                    {tpl[l]}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <CopyButton
                      text={tpl[l]}
                      label={l === "bn" ? "বাংলা কপি করুন" : "Copy English"}
                      doneLabel={l === "bn" ? "কপি হয়েছে" : "Copied"}
                    />
                    <a
                      className="rounded-full bg-wa px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 active:scale-95"
                      target="_blank"
                      rel="noreferrer"
                      href={`https://wa.me/?text=${encodeURIComponent(tpl[l])}`}
                    >
                      WhatsApp
                    </a>
                  </div>
                </div>
              ))}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
