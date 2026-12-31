"use client";

import { useRef, useState } from "react";
import { Field, btnGhost, btnPrimary, inputCls } from "@/components/ui";
import { useStore, type State } from "@/lib/store";
import { LangToggle, useLang } from "@/lib/i18n";
import { PushToggle } from "@/components/PushToggle";

function Card({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="vk-card p-6">
      <h2 className="vk-h-section">{title}</h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export default function SettingsPage() {
  const { state, updateProfile, importState, resetSample } = useStore();
  const { t, lang } = useLang();
  const bn = lang === "bn";
  const p = state.profile;
  const [name, setName] = useState(p.name);
  const [phone, setPhone] = useState(p.phone);
  const [bkash, setBkash] = useState(p.bkashNumber);
  const [bank, setBank] = useState(p.bankDetails);
  const [deadline, setDeadline] = useState(String(p.defaultDeadlineDay));
  const [lateFee, setLateFee] = useState(String(p.defaultLateFee));
  const [saved, setSaved] = useState(false);
  const [msg, setMsg] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const save = () => {
    updateProfile({
      name: name.trim(),
      phone: phone.trim(),
      bkashNumber: bkash.trim(),
      bankDetails: bank.trim(),
      defaultDeadlineDay: Math.min(28, Math.max(1, Number(deadline) || 12)),
      defaultLateFee: Math.max(0, Number(lateFee) || 0),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `varakhata-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importJson = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as State;
      if (!confirm(t("importConfirm"))) return;
      setMsg(importState(parsed) ? t("importDone") : t("importFailed"));
    } catch {
      setMsg(t("importFailed"));
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-5 py-8 sm:px-8 sm:py-10">
      <p className="vk-eyebrow">
        {t("settings")}
      </p>
      <h1 className="mt-3 vk-h-page">
        {t("settingsTitle")}
      </h1>
      <p className="mt-2 text-muted">{t("settingsNote")}</p>

      <div className="mt-8 space-y-6">
        <Card title={t("brokerProfile")}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("yourFullName")}>
              <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
              <span className="mt-1.5 block text-xs leading-relaxed text-muted">
                {bn
                  ? "এই নাম থেকেই নতুন বিল্ডিংয়ের কোড তৈরি হয় — যেমন ফয়সাল হলে FAISAL01, FAISAL02।"
                  : "New building codes are made from this name — Faisal gets FAISAL01, FAISAL02."}
              </span>
            </Field>
            <Field label={t("phoneWhatsapp")}>
              <input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="017..." />
            </Field>
            <Field label={t("yourBkashPay")}>
              <input className={inputCls} value={bkash} onChange={(e) => setBkash(e.target.value)} placeholder="017..." />
            </Field>
            <Field label={t("bankDetails")}>
              <input className={inputCls} value={bank} onChange={(e) => setBank(e.target.value)} placeholder={t("bankPlaceholder")} />
            </Field>
          </div>
        </Card>

        <Card title={t("defaultsTitle")}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("deadlineDay")}>
              <input className={inputCls} type="number" min={1} max={28} value={deadline} onChange={(e) => setDeadline(e.target.value)} />
            </Field>
            <Field label={t("lateFeeOff")}>
              <input className={inputCls} type="number" min={0} value={lateFee} onChange={(e) => setLateFee(e.target.value)} />
            </Field>
          </div>
          <div className="mt-5 flex items-center gap-4">
            <span className="text-sm font-semibold text-muted">{t("language")}</span>
            <LangToggle />
          </div>
        </Card>

        <div className="flex items-center gap-3">
          <button type="button" className={btnPrimary} onClick={save}>
            {saved ? t("profileSaved") : t("saveSettings")}
          </button>
        </div>

        <Card title={t("pushTitle")}>
          <PushToggle who="manager" />
        </Card>

        <Card title={t("dataBackup")}>
          <p className="text-sm leading-relaxed text-muted">{t("backupNote")}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" className={btnPrimary} onClick={exportJson}>
              ⬇ {t("exportJson")}
            </button>
            <button type="button" className={btnGhost} onClick={() => fileRef.current?.click()}>
              ⬆ {t("importJson")}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) importJson(f);
                e.target.value = "";
              }}
            />
          </div>
          {msg && <p className="mt-4 text-sm font-medium text-jade">{msg}</p>}
        </Card>

        <Card title={t("dangerZone")}>
          <button
            type="button"
            className={btnGhost}
            onClick={() => confirm(t("resetConfirm")) && resetSample()}
          >
            {t("resetSample")}
          </button>
        </Card>
      </div>
    </div>
  );
}
