import type { ReactNode } from "react";
import Link from "next/link";

import { SUPPORT_EMAIL } from "@/lib/constants/email";

/**
 * Spec §18 requires a lawyer to review these before launch (Consumer
 * Protection (E-Commerce) Rules, IT Act intermediary rules, DPDP Act), and
 * Razorpay asks for all four during activation. The text here states the rules
 * the product actually enforces, so a reviewer edits wording rather than
 * discovering behaviour. Flip this to false once a lawyer has signed off.
 */
export const LEGAL_REVIEW_PENDING = true;

export const LEGAL_LINKS = [
  { href: "/terms", label: "Terms of Service" },
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/refunds", label: "Refunds & Cancellations" },
  { href: "/prohibited-work", label: "Prohibited Work" },
] as const;

export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <Link href="/" className="text-muted hover:text-foreground text-xs underline underline-offset-4">
        ← Zevi
      </Link>
      <h1 className="mt-6 text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="text-muted mt-2 text-sm">Last updated {updated}</p>

      {LEGAL_REVIEW_PENDING ? (
        <p className="border-border bg-surface-muted mt-6 rounded-lg border px-4 py-3 text-sm">
          This policy is being finalised before Zevi opens to the public. The rules
          below describe how the platform works today. Questions:{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="underline">
            {SUPPORT_EMAIL}
          </a>
          .
        </p>
      ) : null}

      <div className="legal-body mt-8 space-y-6 text-sm leading-relaxed">{children}</div>

      <nav aria-label="Policies" className="border-border mt-12 flex flex-wrap gap-4 border-t pt-6 text-xs">
        {LEGAL_LINKS.map((link) => (
          <Link key={link.href} href={link.href} className="text-muted hover:text-foreground underline">
            {link.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

export function Section({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-base font-semibold">{heading}</h2>
      {children}
    </section>
  );
}
