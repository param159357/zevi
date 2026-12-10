import type { Metadata } from "next";

import { LegalPage, Section } from "@/components/marketing/LegalPage";

export const metadata: Metadata = { title: "Refunds & Cancellations · Zevi" };

export default function RefundsPage() {
  return (
    <LegalPage title="Refunds & Cancellations" updated="7 December 2026">
      <Section heading="When you pay">
        <p>
          Posting a job is free. You pay only when you choose a freelancer. The job price, our
          fee and GST are shown as separate lines before you pay. The job price is held in
          escrow and released to the freelancer only when you accept the work, or when the
          review window ends without a response.
        </p>
      </Section>

      <Section heading="Cancelling a job">
        <p>What a cancellation costs depends on how far the freelancer&apos;s time has run:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>Before anyone is chosen:</strong> nothing. You were never charged.
          </li>
          <li>
            <strong>Within the first 30% of the deadline:</strong> the full job price back,
            minus a ₹15 cancellation fee.
          </li>
          <li>
            <strong>Between 31% and 50%:</strong> 80% of the job price back to you, 20% to the
            freelancer for the time they spent, minus a ₹15 fee.
          </li>
          <li>
            <strong>Past 50%:</strong> a Zevi team member reviews the case. The refund to the
            client is capped at 70% of the job price.
          </li>
          <li>
            <strong>After the work is delivered:</strong> cancellation is no longer available.
            Accept the work, use the free revision, or open a dispute.
          </li>
        </ul>
        <p>Time is measured from the moment a freelancer is assigned, not from when you posted.</p>
      </Section>

      <Section heading="Revisions and disputes">
        <p>
          Every job includes one free revision during the review window. If the work still
          doesn&apos;t match the brief, either side can open a dispute. Opening one freezes the
          money until a person decides: release to the freelancer, refund to the client, or a
          split between them. We aim to respond within 48 hours and decide within 5 days.
        </p>
      </Section>

      <Section heading="How refunds are paid">
        <p>
          Refunds go back to the original payment method, usually within 5–7 working days of
          our confirming them. What is refunded is the job price held in escrow (or the
          refundable share of it, per the rules above). We absorb the payment gateway&apos;s
          fee on refunds; you are not charged for it.
        </p>
      </Section>

      <Section heading="Prohibited jobs">
        <p>
          A job that breaks our Prohibited Work policy is cancelled with a full refund of the job
          price.
        </p>
      </Section>
    </LegalPage>
  );
}
