import type { Metadata } from "next";

import { LegalPage, Section } from "@/components/marketing/LegalPage";
import { SUPPORT_EMAIL } from "@/lib/constants/email";

export const metadata: Metadata = { title: "Privacy Policy · Zevi" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="7 December 2026">
      <Section heading="What we collect, and why">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>Account:</strong> your name, email address and mobile number. Both are
            verified, because every job involves money and both sides need to be reachable.
          </li>
          <li>
            <strong>Freelancer verification (before your first payout only):</strong> legal
            name, date of birth, PAN (required once lifetime earnings pass ₹5,000), and a bank
            account or UPI ID. We store only the last four digits of your PAN and account
            number, plus a keyed fingerprint that tells us whether the same one is used twice.
            The full numbers are not stored in our database.
          </li>
          <li>
            <strong>Work:</strong> job briefs, attachments, samples, deliveries, messages,
            ratings and dispute statements.
          </li>
          <li>
            <strong>Payments:</strong> processed by Razorpay. We never see or store your card
            details.
          </li>
          <li>
            <strong>Safety signals:</strong> IP address and a device fingerprint, used to detect
            fraud, fake accounts and collusion.
          </li>
        </ul>
      </Section>

      <Section heading="Who sees what">
        <p>
          Other users see your first name, ratings, completed-job count and member-since date.
          They never see your email, mobile number or legal name. Contact details typed into
          messages are hidden from the other party. Zevi staff see what they need for support,
          verification and disputes, and every staff action is recorded in a permanent audit
          log.
        </p>
      </Section>

      <Section heading="Who we share it with">
        <p>
          Only the services that run the platform: Razorpay (payments, refunds and identity
          verification), Supabase (database and file storage), Amazon SES (email) and MSG91
          (SMS verification codes). We do not sell your data and we do not show advertising.
        </p>
      </Section>

      <Section heading="How long we keep it">
        <p>
          Delivered files are deleted 7 days after acceptance (30 days after a dispute closes).
          We keep file names, sizes and fingerprints, financial records and audit logs for as
          long as the law requires, because they are the evidence if a payment is ever
          challenged.
        </p>
      </Section>

      <Section heading="Your rights">
        <p>
          You can ask to see, correct or delete your personal data, subject to the records we
          are legally required to keep. Write to{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="underline">
            {SUPPORT_EMAIL}
          </a>
          .
        </p>
      </Section>
    </LegalPage>
  );
}
