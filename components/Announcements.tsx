"use client";

import { useState } from "react";
import { Field, btnPrimary, inputCls } from "@/components/ui";
import { useLang } from "@/lib/i18n";
import { useStore } from "@/lib/store";

/** Manager broadcast composer + recent announcements (dashboard overview). */
export function AnnouncementComposer() {
  const { state, addAnnouncement, deleteAnnouncement, sendDueReminder } = useStore();
  const { t } = useLang();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [buildingId, setBuildingId] = useState("all");
  const [sent, setSent] = useState(false);
  const [reminded, setReminded] = useState(false);

  return (
    <section className="my-6 vk-card p-6">
      <h2 className="vk-h-section">
        {t("announcements")}
      </h2>
      <p className="mt-1 text-sm text-muted">{t("announcementNote")}</p>

      <form
        className="mt-4 grid gap-3 sm:grid-cols-[1fr_220px]"
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim() || !body.trim()) return;
          addAnnouncement({
            title: title.trim(),
            body: body.trim(),
            buildingId: buildingId === "all" ? undefined : buildingId,
          });
          setTitle("");
          setBody("");
          setSent(true);
        }}
      >
        <Field label={t("announcementTitle")}>
          <input
            className={inputCls}
            value={title}
            onChange={(e) => { setTitle(e.target.value); setSent(false); }}
            required
          />
        </Field>
        <Field label={t("sendTo")}>
          <select
            className={inputCls}
            value={buildingId}
            onChange={(e) => setBuildingId(e.target.value)}
          >
            <option value="all">{t("allBuildings")}</option>
            {state.buildings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} · {b.area}
              </option>
            ))}
          </select>
        </Field>
        <div className="sm:col-span-2">
          <Field label={t("announcementBody")}>
            <textarea
              className={`${inputCls} min-h-20`}
              value={body}
              onChange={(e) => { setBody(e.target.value); setSent(false); }}
              required
            />
          </Field>
        </div>
        <div className="flex items-center gap-3 sm:col-span-2">
          <button type="submit" className={btnPrimary}>
            {t("publishAnnouncement")}
          </button>
          <button
            type="button"
            className="vk-btn vk-btn-ghost"
            onClick={() => {
              sendDueReminder(buildingId === "all" ? undefined : buildingId);
              setReminded(true);
            }}
          >
            🔔 {t("sendDueReminder")}
          </button>
          {reminded && (
            <span className="text-sm font-medium text-jade">{t("dueReminderSent")}</span>
          )}
          {sent && (
            <span className="text-sm font-medium text-jade">
              {t("announcementSent")}
            </span>
          )}
        </div>
      </form>

      {state.announcements.length === 0 ? (
        <p className="mt-5 border-t border-line pt-4 text-sm text-muted">
          {t("noAnnouncements")}
        </p>
      ) : (
        <ul className="mt-5 space-y-3 border-t border-line pt-5">
          {state.announcements.slice(0, 5).map((a) => {
            const building = state.buildings.find((b) => b.id === a.buildingId);
            return (
              <li key={a.id} className="vk-panel p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-semibold text-pine">{a.title}</p>
                  <button
                    type="button"
                    className="shrink-0 text-xs font-semibold text-muted transition hover:text-dangerink"
                    onClick={() => deleteAnnouncement(a.id)}
                  >
                    {t("remove")}
                  </button>
                </div>
                <p className="mt-1 text-sm leading-relaxed text-muted">{a.body}</p>
                <p className="mt-2 text-xs text-muted">
                  {a.date} · {building ? building.name : t("allBuildings")}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** Announcements visible to one resident (all-buildings + their building). */
export function TenantAnnouncements({ buildingId }: { buildingId?: string }) {
  const { state } = useStore();
  const { t } = useLang();
  const list = state.announcements.filter(
    (a) => !a.buildingId || a.buildingId === buildingId,
  );
  if (list.length === 0) return null;
  return (
    <section className="mt-6 vk-card p-6">
      <h2 className="vk-h-section">
        {t("announcements")}
      </h2>
      <ul className="mt-4 space-y-3">
        {list.slice(0, 5).map((a) => (
          <li key={a.id} className="vk-panel-mist p-4">
            <p className="font-semibold text-pine">{a.title}</p>
            <p className="mt-1 text-sm leading-relaxed text-muted">{a.body}</p>
            <p className="mt-2 text-xs text-muted">{a.date}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
