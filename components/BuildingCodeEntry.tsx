"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLang } from "@/lib/i18n";
import { normalizeJoinCode, useStore } from "@/lib/store";

/**
 * Resident entry — no login, no password. The manager tells residents a
 * building code (e.g. FAISAL01); typing it here opens that building.
 */
export default function BuildingCodeEntry({ compact = false }: { compact?: boolean }) {
  const { state, ready } = useStore();
  const { lang } = useLang();
  const router = useRouter();
  const bn = lang === "bn";
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = () => {
    const clean = normalizeJoinCode(code);
    if (!clean) {
      setError(bn ? "বিল্ডিং কোডটা লিখুন" : "Please enter your building code");
      return;
    }
    const building = state.buildings.find(
      (b) => normalizeJoinCode(b.joinCode ?? "") === clean,
    );
    if (ready && !building) {
      setError(
        bn
          ? "এই কোডে কোনো বিল্ডিং পাওয়া যায়নি। কোডটা আবার দেখে লিখুন।"
          : "No building found with this code. Please check the code and try again.",
      );
      return;
    }
    setError("");
    setBusy(true);
    window.setTimeout(() => router.push(`/building/${clean}`), 450);
  };

  return (
    <div className={compact ? "" : "vk-card p-5 sm:p-6"}>
      {!compact && (
        <>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-jade">
            {bn ? "বাসিন্দাদের জন্য" : "For residents"}
          </p>
          <h2 className="mt-2 font-display text-2xl font-semibold text-pine">
            {bn ? "বিল্ডিং কোড দিয়ে ঢুকুন" : "Enter your building code"}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">
            {bn
              ? "লগইন লাগবে না। ব্যবস্থাপক যে কোডটা দিয়েছেন, সেটা লিখলেই আপনার বিল্ডিং, রুম আর বিল দেখতে পাবেন।"
              : "No login, no password. Type the code your manager gave you to see your building, choose your room, or check your bill."}
          </p>
        </>
      )}
      <div className={`${compact ? "" : "mt-4"} flex gap-2`}>
        <input
          value={code}
          onChange={(e) => {
            setCode(e.target.value.toUpperCase());
            setError("");
          }}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          placeholder="FAISAL01"
          aria-label={bn ? "বিল্ডিং কোড" : "Building code"}
          autoCapitalize="characters"
          autoComplete="off"
          className="vk-input min-w-0 flex-1 text-center text-lg font-bold uppercase tracking-[0.22em]"
        />
        <button
          type="button"
          onClick={submit}
          disabled={busy}
          className="vk-btn relative shrink-0 overflow-hidden bg-pine px-6 py-3 text-sm font-semibold text-white"
        >
          <span
            aria-hidden
            className="absolute inset-y-0 left-0 bg-jade transition-all duration-500"
            style={{ width: busy ? "100%" : "0%" }}
          />
          <span className="relative">{busy ? "✓" : bn ? "ঢুকুন" : "Enter"} →</span>
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-[#FBE9E7] px-3.5 py-2.5 text-sm font-medium text-[#93302A]">
          {error}
        </p>
      )}
      {!compact && (
        <p className="mt-3 text-xs text-muted">
          {bn ? "ডেমো দেখতে চাইলে কোড লিখুন:" : "Try the demo building with code:"}{" "}
          <button
            type="button"
            className="font-bold tracking-widest text-jade underline-offset-2 hover:underline"
            onClick={() => setCode(state.buildings[0]?.joinCode ?? "FAISAL01")}
          >
            {state.buildings[0]?.joinCode ?? "FAISAL01"}
          </button>
        </p>
      )}
    </div>
  );
}
