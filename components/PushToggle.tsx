"use client";

import { useCallback, useEffect, useState } from "react";
import { btnGhost, btnPrimary } from "@/components/ui";
import { useLang } from "@/lib/i18n";
import { urlBase64ToUint8Array } from "@/lib/push";

/**
 * Web-push opt-in toggle. Permission is requested ONLY on tap.
 * Manager: signed-in session identifies them. Resident: building
 * code + own phone (no login). In demo mode (no database/VAPID yet)
 * the opt-in is stored in localStorage and explained in Bangla.
 */
const DEMO_KEY = "varakhata-push-optin";

type Phase = "loading" | "unsupported" | "denied" | "off" | "on" | "demo-on";

export function PushToggle({
  who,
  code,
  phone,
}: {
  who: "manager" | "resident";
  code?: string;
  phone?: string;
}) {
  const { t, lang } = useLang();
  const [phase, setPhase] = useState<Phase>("loading");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [iosHint, setIosHint] = useState(false);

  const supported = () =>
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window;

  useEffect(() => {
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as { standalone?: boolean }).standalone === true;
    setIosHint(ios && !standalone);
    if (!supported()) {
      setPhase(localStorage.getItem(DEMO_KEY) ? "demo-on" : "unsupported");
      return;
    }
    if (Notification.permission === "denied") {
      setPhase("denied");
      return;
    }
    (async () => {
      try {
        const reg = await navigator.serviceWorker.getRegistration("/sw.js");
        const sub = reg ? await reg.pushManager.getSubscription() : null;
        if (sub) setPhase("on");
        else if (localStorage.getItem(DEMO_KEY)) setPhase("demo-on");
        else setPhase("off");
      } catch {
        setPhase("off");
      }
    })();
  }, []);

  const turnOn = useCallback(async () => {
    setBusy(true);
    setMsg("");
    try {
      const config = await fetch("/api/push/config")
        .then((r) => r.json())
        .catch(() => null);
      if (!config?.enabled || !config.publicKey || !supported()) {
        // Demo mode: remember the opt-in on this phone only.
        localStorage.setItem(
          DEMO_KEY,
          JSON.stringify({ who, code: code ?? null, at: new Date().toISOString() }),
        );
        setPhase("demo-on");
        setMsg(t("pushDemoNote"));
        return;
      }
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setPhase(permission === "denied" ? "denied" : "off");
        return;
      }
      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(config.publicKey) as BufferSource,
        }));
      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subscription: sub.toJSON(),
          lang,
          ...(who === "resident" ? { code, phone } : {}),
        }),
      });
      if (!res.ok) throw new Error("subscribe failed");
      localStorage.removeItem(DEMO_KEY);
      setPhase("on");
    } catch {
      setMsg(t("pushFailed"));
    } finally {
      setBusy(false);
    }
  }, [who, code, phone, lang, t]);

  const turnOff = useCallback(async () => {
    setBusy(true);
    setMsg("");
    try {
      localStorage.removeItem(DEMO_KEY);
      if (supported()) {
        const reg = await navigator.serviceWorker.getRegistration("/sw.js");
        const sub = reg ? await reg.pushManager.getSubscription() : null;
        if (sub) {
          await fetch("/api/push/subscribe", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ endpoint: sub.endpoint }),
          }).catch(() => {});
          await sub.unsubscribe().catch(() => {});
        }
      }
      setPhase("off");
    } finally {
      setBusy(false);
    }
  }, []);

  if (phase === "loading") return null;

  return (
    <div>
      <p className="text-sm leading-relaxed text-muted">
        {who === "manager" ? t("pushNoteManager") : t("pushNoteResident")}
      </p>
      {iosHint && phase !== "on" && (
        <p className="mt-2 text-sm leading-relaxed text-muted">{t("pushIosHint")}</p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {phase === "on" || phase === "demo-on" ? (
          <>
            <span className="text-sm font-semibold text-jade">{t("pushIsOn")}</span>
            <button type="button" className={btnGhost} onClick={turnOff} disabled={busy}>
              {t("pushOff")}
            </button>
          </>
        ) : phase === "denied" ? (
          <p className="text-sm font-medium text-dangerink">{t("pushDenied")}</p>
        ) : phase === "unsupported" ? (
          <p className="text-sm text-muted">{t("pushUnsupported")}</p>
        ) : (
          <button type="button" className={btnPrimary} onClick={turnOn} disabled={busy}>
            🔔 {t("pushOn")}
          </button>
        )}
      </div>
      {msg && <p className="mt-2 text-sm font-medium text-jade">{msg}</p>}
    </div>
  );
}
