"use client";

import { use, useState } from "react";
import Logo from "@/components/Logo";
import { Field, btnPrimary, inputCls } from "@/components/ui";
import { LangToggle, useLang } from "@/lib/i18n";
import { seatLocation, taka, useStore } from "@/lib/store";

export default function JoinPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = use(params);
  const { state, ready, submitInvite } = useStore();
  const { t } = useLang();
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    phone: "",
    fatherName: "",
    fatherPhone: "",
    bkash: "",
    facebook: "",
  });

  const invite = state.invites.find((i) => i.code === code);
  const seat = invite && state.seats.find((s) => s.id === invite.seatId);
  const validInvite =
    invite && invite.status === "open" && seat && !seat.tenantId;

  const set = (key: keyof typeof form) => (value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const submit = () => {
    if (
      !form.name.trim() ||
      !form.phone.trim() ||
      !form.fatherName.trim() ||
      !form.fatherPhone.trim()
    ) {
      setError(t("requiredNote"));
      return;
    }
    const ok = submitInvite(code, {
      name: form.name.trim(),
      phone: form.phone.trim(),
      fatherName: form.fatherName.trim(),
      fatherPhone: form.fatherPhone.trim(),
      bkash: form.bkash.trim() || undefined,
      facebook: form.facebook.trim() || undefined,
    });
    if (ok) setDone(true);
    else setError(t("inviteInvalid"));
  };

  return (
    <main id="main" className="min-h-screen bg-stone text-ink">
      <header className="mx-auto flex w-full max-w-2xl items-center justify-between px-5 py-5">
        <Logo markClassName="h-10 w-10" />
        <LangToggle />
      </header>

      <section className="mx-auto w-full max-w-2xl px-5 pb-16">
        <div className="rounded-3xl border border-line bg-white p-6 shadow-soft sm:p-8">
          {!ready ? (
            <p className="py-10 text-center text-muted">…</p>
          ) : done ? (
            <div className="py-8 text-center">
              <p className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-mist text-2xl text-jade">
                ✓
              </p>
              <h1 className="mt-5 font-display text-3xl font-semibold text-pine">
                {t("joinDoneTitle")}
              </h1>
              <p className="mx-auto mt-2 max-w-md leading-relaxed text-muted">
                {t("joinDoneNote")}
              </p>
            </div>
          ) : !validInvite ? (
            <div className="py-8 text-center">
              <h1 className="font-display text-3xl font-semibold text-pine">
                {t("joinTitle")}
              </h1>
              <p className="mx-auto mt-3 max-w-md leading-relaxed text-muted">
                {t("inviteInvalid")}
              </p>
            </div>
          ) : (
            <>
              <h1 className="font-display text-3xl font-semibold tracking-[-0.02em] text-pine">
                {t("joinTitle")}
              </h1>
              <p className="mt-2 leading-relaxed text-muted">{t("joinNote")}</p>
              <p className="mt-4 rounded-2xl bg-stone p-4 text-sm font-semibold text-pine">
                {seatLocation(state, seat.id)} · {t("seatRent")}{" "}
                {taka(seat.rent)}
              </p>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <Field label={`${t("fullName")} *`}>
                  <input
                    className={inputCls}
                    value={form.name}
                    onChange={(e) => set("name")(e.target.value)}
                    autoComplete="name"
                  />
                </Field>
                <Field label={`${t("phoneWhatsapp")} *`}>
                  <input
                    className={inputCls}
                    value={form.phone}
                    onChange={(e) => set("phone")(e.target.value)}
                    placeholder="017…"
                    inputMode="tel"
                    autoComplete="tel"
                  />
                </Field>
                <Field label={`${t("fatherName")} *`}>
                  <input
                    className={inputCls}
                    value={form.fatherName}
                    onChange={(e) => set("fatherName")(e.target.value)}
                  />
                </Field>
                <Field label={`${t("fatherPhone")} *`}>
                  <input
                    className={inputCls}
                    value={form.fatherPhone}
                    onChange={(e) => set("fatherPhone")(e.target.value)}
                    placeholder="018…"
                    inputMode="tel"
                  />
                </Field>
                <Field label={t("bkashOptional")}>
                  <input
                    className={inputCls}
                    value={form.bkash}
                    onChange={(e) => set("bkash")(e.target.value)}
                    placeholder="017…"
                    inputMode="tel"
                  />
                </Field>
                <Field label={t("facebookOptional")}>
                  <input
                    className={inputCls}
                    value={form.facebook}
                    onChange={(e) => set("facebook")(e.target.value)}
                  />
                </Field>
              </div>

              {error && (
                <p className="mt-4 text-sm font-semibold text-[#93302A]">
                  {error}
                </p>
              )}
              <button
                type="button"
                className={`${btnPrimary} mt-6 w-full py-3.5`}
                onClick={submit}
              >
                {t("submitJoin")}
              </button>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
