"use client";

import PublicShell, { Section } from "@/components/PublicShell";
import { useLang } from "@/lib/i18n";

export default function TermsPage() {
  const { t } = useLang();
  return (
    <PublicShell title={t("termsTitle")}>
      <p className="font-bangla rounded-2xl border border-line bg-white p-5 leading-relaxed text-muted">
        সংক্ষেপে: VaraKhata একটি হিসাব রাখার সফটওয়্যার। ভাড়ার চুক্তি ব্যবস্থাপক ও বাসিন্দার মধ্যে,
        টাকা সরাসরি ব্যবস্থাপকের কাছে যায়। ফ্রি পাইলটের পর প্রতি সক্রিয় সিটে মাসে ৫ টাকা।
      </p>
      <p className="mt-4 text-sm text-muted">{t("lastUpdated")}: 31 December 2026</p>

      <Section heading="The service">
        <p>
          VaraKhata is rent-management software for property managers and landlords in Bangladesh: buildings,
          rooms, seats, monthly bills, payment records, reminders, reports and a public To-Let feed.
          VaraKhata is not a party to any rental agreement and does not collect rent on anyone's
          behalf.
        </p>
      </Section>
      <Section heading="Accounts and responsibilities">
        <p>
          Managers are responsible for the accuracy of their building, rent and resident records, for
          the deadline and late-fee settings they choose, and for approving payments only after
          checking the TrxID or cash received. Residents are responsible for correct profile
          information and for paying by the deadline their manager sets.
        </p>
      </Section>
      <Section heading="Pricing">
        <p>
          A free 2-month pilot is followed by BDT 5 per active seat per month, invoiced monthly.
          Vacant seats are not charged. Prices may change with at least 30 days' notice inside the
          workspace; a manager who does not accept a change may export their data and close the
          account before it applies.
        </p>
      </Section>
      <Section heading="To-Let listings">
        <p>
          Anyone posting a listing must have the right to offer that room or seat and must keep the
          rent and contact details truthful. VaraKhata may hide or remove listings reported as fake
          or misleading, and may suspend accounts that repeatedly post them.
        </p>
      </Section>
      <Section heading="Data ownership">
        <p>
          Workspace data belongs to the manager who created it. CSV export and full backup are
          available at any time. Our handling of personal information is described in the Privacy
          policy.
        </p>
      </Section>
      <Section heading="Availability and liability">
        <p>
          We work to keep VaraKhata available and correct, but the service is provided as-is. The
          manager's own records and receipts remain the final proof in any rent dispute; VaraKhata is
          a record-keeping tool, not a court or an escrow.
        </p>
      </Section>
    </PublicShell>
  );
}
