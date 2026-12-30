"use client";

import { useEffect, useState } from "react";
import Logo from "@/components/Logo";
import { useLang } from "@/lib/i18n";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "varakhata-install-dismissed";

/** Registers the service worker (offline shell fallback). */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        /* offline shell is best-effort */
      });
    }
  }, []);
  return null;
}

/** Install banner — shows when the browser offers installation. */
export default function InstallPrompt() {
  const { t } = useLang();
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    if (localStorage.getItem(DISMISS_KEY)) return;
    if (window.matchMedia("(display-mode: standalone)").matches) return;
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
      setHidden(false);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (hidden || !deferred) return null;

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, "1");
    setHidden(true);
  };

  return (
    <div className="fixed inset-x-4 bottom-20 z-50 mx-auto flex max-w-md items-center gap-3 rounded-3xl border border-line bg-white p-4 shadow-soft lg:bottom-6">
      <Logo wordmark={false} markClassName="h-11 w-11 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-pine">{t("installApp")}</p>
        <p className="text-xs leading-relaxed text-muted">{t("installNote")}</p>
      </div>
      <div className="flex shrink-0 flex-col gap-1.5">
        <button
          type="button"
          className="rounded-full bg-pine px-4 py-2 text-xs font-semibold text-white transition hover:bg-jade"
          onClick={async () => {
            await deferred.prompt();
            const choice = await deferred.userChoice;
            if (choice.outcome === "accepted") setHidden(true);
            else dismiss();
          }}
        >
          {t("install")}
        </button>
        <button
          type="button"
          className="rounded-full px-4 py-1 text-xs font-semibold text-muted transition hover:text-pine"
          onClick={dismiss}
        >
          {t("notNow")}
        </button>
      </div>
    </div>
  );
}
