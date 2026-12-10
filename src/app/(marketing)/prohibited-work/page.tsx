import type { Metadata } from "next";

import { LegalPage, Section } from "@/components/marketing/LegalPage";

export const metadata: Metadata = { title: "Prohibited Work · Zevi" };

export default function ProhibitedWorkPage() {
  return (
    <LegalPage title="Prohibited Work" updated="7 December 2026">
      <p>These jobs cannot be posted, accepted or delivered on Zevi.</p>

      <Section heading="Academic dishonesty">
        <p>
          Assignments, projects, theses, exams, or anything that will be submitted as a
          student&apos;s own work. Formatting, proofreading, tutoring and designing the
          presentation of work the student has already done are allowed.
        </p>
      </Section>

      <Section heading="Everything else we don't allow">
        <ul className="list-disc space-y-1 pl-5">
          <li>Anything that requires someone else&apos;s login credentials.</li>
          <li>Adult or sexual content.</li>
          <li>Impersonation: writing as someone else, fake reviews, fake profiles.</li>
          <li>Anything illegal, or that promotes harm, hatred or violence.</li>
          <li>Copyright infringement: copied logos, pirated assets, ripped stock media.</li>
          <li>Deceptive material: fake documents, forged certificates, misleading ads.</li>
          <li>Work delivered or samples submitted that were made by someone else.</li>
        </ul>
      </Section>

      <Section heading="What happens">
        <p>
          A prohibited job is cancelled and the client receives a full refund of the job price.
          Clients who post prohibited work repeatedly are banned. Freelancers who knowingly
          take it share the penalty. Plagiarised samples or deliveries lead to an immediate
          permanent ban, and any pending earnings are frozen.
        </p>
      </Section>
    </LegalPage>
  );
}
