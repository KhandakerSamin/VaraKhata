"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Logo from "@/components/Logo";
import { Field, btnPrimary, inputCls } from "@/components/ui";
import { LangToggle, useLang } from "@/lib/i18n";
import { roleHome, saveSession, type Role } from "@/lib/session";

export default function LoginPage() {
  const { t } = useLang();
  const router = useRouter();
  const [tab, setTab] = useState<"login" | "signup">("login");
  const [role, setRole] = useState<"broker" | "tenant">("broker");
  const [name, setName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const go = (r: Role, id: string, nm?: string) => {
    saveSession({
      role: r,
      identifier: id,
      name: nm || undefined,
      loginAt: new Date().toISOString(),
    });
    router.push(roleHome[r]);
  };

  const submit = () => {
    if (!identifier.trim() || password.length < 4) {
      setError(t("loginRequired"));
      return;
    }
    go(role, identifier.trim(), name.trim());
  };

  const tabCls = (on: boolean) =>
    `flex-1 rounded-full px-4 py-2.5 text-sm font-semibold transition ${
      on ? "bg-pine text-white" : "text-muted hover:text-pine"
    }`;
  const roleCls = (on: boolean) =>
    `flex-1 rounded-2xl border px-4 py-3.5 text-sm font-semibold transition ${
      on
        ? "border-pine bg-mist text-pine"
        : "border-line bg-white text-muted hover:border-jade"
    }`;

  return (
    <main id="main" className="min-h-screen bg-stone px-5 py-8 text-ink">
      <div className="mx-auto w-full max-w-md">
        <div className="flex items-center justify-between">
          <Link href="/">
            <Logo markClassName="h-10 w-10" />
          </Link>
          <LangToggle />
        </div>

        <div className="mt-10 rounded-3xl border border-line bg-white p-6 shadow-soft sm:p-8">
          <h1 className="font-display text-3xl font-semibold tracking-[-0.02em] text-pine">
            {t("loginTitle")}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {t("loginNote")}
          </p>

          <div className="mt-6 flex rounded-full border border-line bg-stone p-1">
            <button type="button" className={tabCls(tab === "login")} onClick={() => setTab("login")}>
              {t("login")}
            </button>
            <button type="button" className={tabCls(tab === "signup")} onClick={() => setTab("signup")}>
              {t("signup")}
            </button>
          </div>

          <div className="mt-4 flex gap-3">
            <button type="button" className={roleCls(role === "broker")} onClick={() => setRole("broker")}>
              ▦ {t("iAmBroker")}
            </button>
            <button type="button" className={roleCls(role === "tenant")} onClick={() => setRole("tenant")}>
              ◎ {t("iAmTenant")}
            </button>
          </div>

          <div className="mt-5 space-y-4">
            {tab === "signup" && (
              <Field label={t("yourFullName")}>
                <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
              </Field>
            )}
            <Field label={t("phoneOrEmail")}>
              <input
                className={inputCls}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="017... / you@example.com"
                autoComplete="username"
              />
            </Field>
            <Field label={t("password")}>
              <input
                className={inputCls}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={tab === "signup" ? "new-password" : "current-password"}
                onKeyDown={(e) => e.key === "Enter" && submit()}
              />
            </Field>
          </div>

          {error && (
            <p className="mt-4 rounded-2xl bg-[#FBE9E7] px-4 py-3 text-sm font-medium text-[#93302A]">
              {error}
            </p>
          )}

          <button type="button" className={`${btnPrimary} mt-6 w-full py-3`} onClick={submit}>
            {tab === "login" ? t("login") : t("signup")}
          </button>

          <div className="mt-6 space-y-2 border-t border-line pt-5 text-center">
            <button
              type="button"
              className="block w-full text-sm font-semibold text-jade transition hover:text-pine"
              onClick={() => go("admin", "admin@varakhata.demo", "Super Admin")}
            >
              ⬡ {t("adminDemo")}
            </button>
            <Link
              href="/dashboard"
              className="block text-sm font-semibold text-muted transition hover:text-pine"
            >
              {t("continueDemo")}
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
