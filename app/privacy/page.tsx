"use client";

import PublicShell, { Section } from "@/components/PublicShell";
import { useLang } from "@/lib/i18n";

export default function PrivacyPage() {
  const { t } = useLang();
  return (
    <PublicShell title={t("privacyTitle")}>
      <p className="font-bangla rounded-2xl border border-line bg-white p-5 leading-relaxed text-muted">
        সংক্ষেপে: আপনার খাতা আপনারই। ব্যবস্থাপকের ডেটা ব্যবস্থাপকের, বাসিন্দার তথ্য শুধু তার ব্যবস্থাপকের কাছেই থাকে,
        আর যেকোনো সময় পুরো ডেটা এক্সপোর্ট করে নিয়ে যাওয়া যায়। আমরা ভাড়ার টাকা ধরে রাখি না, ডেটা বিক্রি করি না।
      </p>
      <p className="mt-4 text-sm text-muted">{t("lastUpdated")}: 31 December 2026</p>

      <Section heading="What we store">
        <p>
          VaraKhata stores what a rent khata holds: manager and building details, rooms and seats,
          resident profiles (name, phone, father's name and phone, and optional bKash number, Facebook
          ID, NID or student ID if the resident chooses to add them), bills, payments with TrxIDs,
          complaints, expenses and To-Let listings.
        </p>
      </Section>
      <Section heading="Whose data it is">
        <p>
          A manager's workspace belongs to that manager. Resident information is visible to their own
          manager (and the manager's caretaker for collection purposes), not to other managers or the
          public. Public To-Let listings show only what the poster chose to publish — area, rent and
          a contact number.
        </p>
      </Section>
      <Section heading="Export and deletion — your data leaves with you">
        <p>
          Managers can export residents, bills and payments to CSV and download a full workspace backup
          at any time, without asking us. If a manager closes their account, their workspace data is
          deleted after export, except records we must keep for billing or legal reasons under
          Bangladeshi law.
        </p>
      </Section>
      <Section heading="Payments">
        <p>
          Rent is paid by residents directly to the manager by bKash, bank or cash. VaraKhata records
          the payment and TrxID for the ledger; it never receives, holds or forwards rent money, and
          never asks for bKash PINs or passwords.
        </p>
      </Section>
      <Section heading="What we do not do">
        <p>
          We do not sell personal data, do not show advertising based on resident profiles, and do not
          read WhatsApp messages — reminders open WhatsApp with a prepared message that the manager
          sends themselves.
        </p>
      </Section>
      <Section heading="Security and questions">
        <p>
          Access is role-based (Super Admin, manager, resident, caretaker). For any privacy question or
          a correction to your information, contact us through the Help page.
        </p>
      </Section>
    </PublicShell>
  );
}
