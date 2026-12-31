import { describe, expect, it } from "vitest";
import {
  buildPushPayload, dueReminderDaysLeft, isValidSubscription, monthText,
  pushTagFor, pushUrlFor, shouldPrunePushError, urlBase64ToUint8Array,
  vapidConfigured,
} from "./push";

const ctx = { buildingName: "Haji Villa", code: "FAISAL01", month: "2026-12" };

describe("push payloads", () => {
  it("announcement uses manager title/body, resident code routing", () => {
    const p = buildPushPayload("announcement", { ...ctx, title: "পানি বন্ধ", body: "কাল সকালে" }, "bn");
    expect(p.title).toBe("পানি বন্ধ");
    expect(p.body).toBe("কাল সকালে");
    expect(p.url).toBe("/building/FAISAL01");
  });

  it("bill-generated in Bangla with amount, month, deadline", () => {
    const p = buildPushPayload("bill-generated",
      { ...ctx, amount: 3250, deadlineDay: 12 }, "bn");
    expect(p.title).toContain("ডিসেম্বর 2026");
    expect(p.body).toContain("৳3,250");
    expect(p.body).toContain("12");
    expect(p.tag).toBe("vk-bill-generated-faisal01-2026-12");
  });

  it("due-reminder English with due and days left", () => {
    const p = buildPushPayload("due-reminder", { ...ctx, due: 1500, daysLeft: 2 }, "en");
    expect(p.title).toBe("Rent still due");
    expect(p.body).toContain("৳1,500");
    expect(p.body).toContain("December 2026");
    expect(p.body).toContain("2 day(s) left");
  });

  it("join-request routes manager to residents page", () => {
    const p = buildPushPayload("join-request",
      { ...ctx, residentName: "Rakib", room: "302" }, "en");
    expect(p.url).toBe("/dashboard/tenants");
    expect(p.body).toContain("Rakib");
    expect(p.body).toContain("302");
  });

  it("payment-approved shows remaining due, or thanks when settled", () => {
    const part = buildPushPayload("payment-approved", { ...ctx, amount: 2000, due: 1250 }, "bn");
    expect(part.body).toContain("৳2,000");
    expect(part.body).toContain("৳1,250");
    const full = buildPushPayload("payment-approved", { ...ctx, amount: 3250, due: 0 }, "en");
    expect(full.body).toContain("Thank you");
  });

  it("routing falls back home without a code; tags dedupe per building", () => {
    expect(pushUrlFor("announcement", {})).toBe("/");
    expect(pushUrlFor("announcement", { code: "faisal-01" })).toBe("/building/FAISAL01");
    expect(pushTagFor("announcement", ctx)).toBe(pushTagFor("announcement", { ...ctx }));
    expect(monthText("2027-01", "bn")).toBe("জানুয়ারি 2027");
    expect(monthText(undefined, "en")).toBe("");
  });
});

describe("subscription validation", () => {
  const good = {
    endpoint: "https://fcm.googleapis.com/fcm/send/abc123",
    keys: { p256dh: "B".repeat(87), auth: "a".repeat(22) },
  };
  it("accepts a real browser subscription shape", () => {
    expect(isValidSubscription(good)).toBe(true);
  });
  it("rejects junk", () => {
    expect(isValidSubscription(null)).toBe(false);
    expect(isValidSubscription({ endpoint: "http://x", keys: good.keys })).toBe(false);
    expect(isValidSubscription({ endpoint: good.endpoint, keys: { p256dh: "short", auth: "a".repeat(22) } })).toBe(false);
    expect(isValidSubscription({ endpoint: good.endpoint })).toBe(false);
    expect(isValidSubscription({ endpoint: good.endpoint, keys: { p256dh: "B".repeat(87), auth: "has space!!" } })).toBe(false);
  });
});

describe("vapid helpers", () => {
  it("urlBase64ToUint8Array decodes base64url with padding", () => {
    // "hello?" in base64url
    expect([...urlBase64ToUint8Array("aGVsbG8_")]).toEqual([104, 101, 108, 108, 111, 63]);
    expect(urlBase64ToUint8Array("B".repeat(87)).length).toBe(65);
  });
  it("vapidConfigured needs both plausible keys", () => {
    expect(vapidConfigured({})).toBe(false);
    expect(vapidConfigured({ VAPID_PUBLIC_KEY: "B".repeat(87) })).toBe(false);
    expect(vapidConfigured({
      VAPID_PUBLIC_KEY: "B".repeat(87), VAPID_PRIVATE_KEY: "a".repeat(43),
    })).toBe(true);
    expect(vapidConfigured({
      VAPID_PUBLIC_KEY: "not a key!", VAPID_PRIVATE_KEY: "a".repeat(43),
    })).toBe(false);
  });
  it("prunes only gone subscriptions", () => {
    expect(shouldPrunePushError(410)).toBe(true);
    expect(shouldPrunePushError(404)).toBe(true);
    expect(shouldPrunePushError(500)).toBe(false);
    expect(shouldPrunePushError(undefined)).toBe(false);
  });
});

describe("due reminder schedule", () => {
  const on = (day: number) => new Date(2026, 11, day);
  it("fires 2 days, 1 day before, and on deadline day", () => {
    expect(dueReminderDaysLeft(12, on(10))).toBe(2);
    expect(dueReminderDaysLeft(12, on(11))).toBe(1);
    expect(dueReminderDaysLeft(12, on(12))).toBe(0);
  });
  it("silent on other days", () => {
    expect(dueReminderDaysLeft(12, on(1))).toBeNull();
    expect(dueReminderDaysLeft(12, on(13))).toBeNull();
    expect(dueReminderDaysLeft(12, on(28))).toBeNull();
  });
});
