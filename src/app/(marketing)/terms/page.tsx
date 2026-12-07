import type { Metadata } from "next";
import Link from "next/link";

import { LegalPage, Section } from "@/components/marketing/LegalPage";

export const metadata: Metadata = { title: "Terms of Service · Zevi" };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service" updated="7 December 2026">
      <Section heading="What Zevi is">
        <p>
          Zevi is a marketplace that connects people who need digital work done
          (&ldquo;clients&rdquo;) with independent people who do it
          (&ldquo;freelancers&rdquo;). Zevi is not a party to the work itself. We hold payment
          in escrow, run the rules below, and decide disputes.
        </p>
      </Section>

      <Section heading="Accounts">
        <ul className="list-disc space-y-1 pl-5">
          <li>You must be 18 or older and verify your email address and mobile number.</li>
          <li>One person, one account. Information you give us must be true.</li>
          <li>
            Freelancers are approved on their work samples before they can opt in to jobs, and
            verify their identity and payout account before their first payout. If the name on
            a payout account doesn&apos;t match the verified identity, payouts to that account
            are blocked.
          </li>
        </ul>
      </Section>

      <Section heading="How a job works">
        <ol className="list-decimal space-y-1 pl-5">
          <li>The client posts a brief with a budget (minimum ₹149) and a deadline. Posting is free.</li>
          <li>Approved freelancers in that category opt in with three short answers.</li>
          <li>The client chooses one and pays. The job price is held in escrow.</li>
          <li>The freelancer delivers through Zevi. Visual work is shown as a watermarked preview.</li>
          <li>
            The client accepts, asks for the one free revision, or opens a dispute. If the client
            does nothing, the work is accepted automatically after 36 hours (3 days for jobs of
            ₹1,000 or more).
          </li>
          <li>On acceptance the clean files unlock and the freelancer&apos;s earning is confirmed.</li>
        </ol>
      </Section>

      <Section heading="Fees">
        <p>
          Both sides pay a commission on the job price, shown as a separate line before
          payment, with GST added on top as its own line. The client always pays the larger
          share. Rates fall as the job gets bigger: 7% + 6% under ₹500 (minimum ₹25 combined),
          6% + 5% from ₹500, 5% + 4% from ₹2,000, and 4.5% + 3.5% from ₹5,000, capped at
          ₹1,500 per job. Applying to jobs is always free.
        </p>
      </Section>

      <Section heading="Payouts">
        <p>
          Accepted earnings become payable 48 hours after acceptance and are paid in the next
          twice-weekly cycle (cycles close at the end of Wednesday and Sunday, India time).
          Earnings on a new client&apos;s first three jobs are held for 14 days as protection
          against chargebacks.
        </p>
      </Section>

      <Section heading="Working together">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Keep communication, files and payment on Zevi. Taking a job off the platform removes
            escrow and dispute protection and can lead to a warning, a rating penalty or
            suspension.
          </li>
          <li>
            Ratings are blind: neither side sees the other&apos;s until both have rated or 14
            days have passed. Ratings cannot be edited.
          </li>
          <li>
            Abandoning an assigned job carries penalties, including deductions and suspension.
          </li>
        </ul>
      </Section>

      <Section heading="Ownership">
        <p>
          When the client accepts the work and the freelancer is paid, the client owns the
          delivered work for the purpose described in the brief, unless the brief says
          otherwise. Freelancers may show completed work in their portfolio unless the client
          asks them not to. Freelancers promise the work is their own.
        </p>
      </Section>

      <Section heading="Disputes and enforcement">
        <p>
          Either side can open a dispute. A Zevi reviewer decides: release, refund or split.
          We can warn, suspend or ban accounts that break these terms or our{" "}
          <Link href="/prohibited-work" className="underline">
            Prohibited Work
          </Link>{" "}
          policy, and every such action is recorded with a reason. Refunds follow our{" "}
          <Link href="/refunds" className="underline">
            Refunds &amp; Cancellations
          </Link>{" "}
          policy.
        </p>
      </Section>

      <Section heading="Governing law">
        <p>These terms are governed by the laws of India.</p>
      </Section>
    </LegalPage>
  );
}
