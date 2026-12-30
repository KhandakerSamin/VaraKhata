"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Logo from "@/components/Logo";
import BuildingCodeEntry from "@/components/BuildingCodeEntry";
import { Field, inputCls } from "@/components/ui";
import { LangToggle, useLang } from "@/lib/i18n";
import { saveSession } from "@/lib/session";

/**
 * Login is only for the Manager (and Super Admin) — it protects the money
 * records. Residents never log in: they enter with a building code.
 */
export default function LoginPage() {
  const { lang } = useLang();
  const bn = lang === "bn";
  const router = useRouter();
  const [tab, setTab] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = () => {
    if (!identifier.trim() || password.length < 4) {
      setError(bn ? "মোবাইল/ইমেইল আর কমপক্ষে ৪ অক্ষরের পাসওয়ার্ড দিন" : "Enter your phone/email and a password of at least 4 characters");
      return;
    }
    setError("");
    setBusy(true);
    window.setTimeout(() => {
      saveSession({ role: "broker", identifier: identifier.trim(), name: name.trim() || undefined, loginAt: new Date().toISOString() });
      router.push("/dashboard");
    }, 550);
  };

  const tabCls = (on: boolean) =>
    `relative z-10 flex-1 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors duration-300 ${on ? "text-white" : "text-muted hover:text-pine"}`;

  return (
    <main id="main" className="min-h-screen px-5 py-8 text-ink">
      <div className="mx-auto w-full max-w-md">
        <div className="flex items-center justify-between">
          <Link href="/"><Logo markClassName="h-10 w-10" /></Link>
          <LangToggle />
        </div>

        <div className="vk-card mt-10 p-6 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-jade">
            {bn ? "ব্যবস্থাপক" : "Property Manager"}
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-[-0.02em] text-pine">
            {bn ? "ব্যবস্থাপক লগইন" : "Manager login"}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {bn
              ? "লগইন শুধু ব্যবস্থাপকের জন্য — হিসাবের নিরাপত্তার জন্য। বাসিন্দাদের লগইন লাগে না, তারা বিল্ডিং কোড দিয়েই ঢোকেন।"
              : "Login is only for the manager, to keep the rent records safe. Residents never log in — they enter with a building code."}
          </p>

          <div className="relative mt-6 flex rounded-full border border-line bg-stone p-1">
            <span aria-hidden className="absolute inset-y-1 w-[calc(50%-4px)] rounded-full bg-pine transition-transform duration-300 ease-out"
              style={{ transform: tab === "signup" ? "translateX(calc(100% + 4px))" : "translateX(4px)" }} />
            <button type="button" className={tabCls(tab === "login")} onClick={() => setTab("login")}>
              {bn ? "লগইন" : "Log in"}
            </button>
            <button type="button" className={tabCls(tab === "signup")} onClick={() => setTab("signup")}>
              {bn ? "অ্যাকাউন্ট খুলুন" : "Create account"}
            </button>
          </div>

          <div className="mt-5 space-y-4">
            {tab === "signup" && (
              <Field label={bn ? "আপনার পুরো নাম" : "Your full name"}>
                <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder={bn ? "যেমন: ফয়সাল রহমান" : "e.g. Faisal Rahman"} />
              </Field>
            )}
            <Field label={bn ? "মোবাইল বা ইমেইল" : "Phone or email"}>
              <input className={inputCls} value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="017… / you@example.com" autoComplete="username" />
            </Field>
            <Field label={bn ? "পাসওয়ার্ড" : "Password"}>
              <input className={inputCls} type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                autoComplete={tab === "signup" ? "new-password" : "current-password"}
                onKeyDown={(e) => e.key === "Enter" && submit()} />
            </Field>
          </div>
          {tab === "signup" && (
            <p className="mt-3 rounded-xl bg-mist px-3.5 py-2.5 text-xs leading-relaxed text-pine">
              {bn
                ? "আপনার নাম থেকেই বিল্ডিং কোড তৈরি হবে — যেমন ফয়সাল হলে FAISAL01, FAISAL02। বাসিন্দারা এই কোড দিয়েই ঢুকবেন।"
                : "Your building codes come from your name — Faisal gets FAISAL01, FAISAL02. Residents enter with that code."}
            </p>
          )}

          {error && <p role="alert" className="mt-4 rounded-2xl bg-[#FBE9E7] px-4 py-3 text-sm font-medium text-[#93302A]">{error}</p>}

          <button type="button" onClick={submit} disabled={busy}
            className="vk-btn relative mt-6 w-full overflow-hidden bg-pine py-3.5 text-sm font-semibold text-white">
            <span aria-hidden className="absolute inset-y-0 left-0 bg-jade transition-all duration-500" style={{ width: busy ? "100%" : "0%" }} />
            <span className="relative">
              {busy ? "✓" : tab === "login" ? (bn ? "ড্যাশবোর্ডে যান" : "Open my dashboard") : (bn ? "অ্যাকাউন্ট খুলুন" : "Create manager account")}
            </span>
          </button>

          <div className="mt-6 space-y-2 border-t border-line pt-5 text-center">
            <button type="button" className="block w-full text-sm font-semibold text-jade transition hover:text-pine"
              onClick={() => {
                saveSession({ role: "admin", identifier: "admin@varakhata.demo", name: "Super Admin", loginAt: new Date().toISOString() });
                router.push("/admin");
              }}>
              ⬡ {bn ? "Super Admin ডেমো" : "Super Admin demo"}
            </button>
            <Link href="/dashboard" className="block text-sm font-semibold text-muted transition hover:text-pine">
              {bn ? "ডেমো ড্যাশবোর্ড দেখুন" : "Continue to demo dashboard"}
            </Link>
          </div>
        </div>

        <div className="mt-5">
          <BuildingCodeEntry />
        </div>
      </div>
    </main>
  );
}
