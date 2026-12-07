import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AuthCard } from "@/components/auth/AuthCard";
import { RoleChooser, type RoleOption } from "@/components/auth/RoleChooser";
import { destinationFor, getAuthContext } from "@/lib/auth/session";
import { AUTH_ROUTES } from "@/lib/constants/auth";
import styles from "@/components/auth/auth.module.css";

export const metadata: Metadata = { title: "Join Zevi" };

const OPTIONS: Array<RoleOption & { href: string }> = [
  {
    role: "client",
    title: "I’m here to hire",
    blurb: "Post a job, pick from a shortlist, pay only once you've chosen someone.",
    href: AUTH_ROUTES.signupClient,
  },
  {
    role: "worker",
    title: "I’m here to freelance",
    blurb: "Show your samples, get approved, take jobs in up to three categories.",
    href: AUTH_ROUTES.signupWorker,
  },
];

export default async function SignupPage() {
  const context = await getAuthContext();

  // `choose_role` resolves to this page, so redirecting on it would loop.
  // Every other step belongs somewhere else.
  if (context && !context.isBlocked && context.step !== "choose_role") {
    redirect(destinationFor(context.step, context.profile, context.intendedRole));
  }

  const signedInWithoutRole = context?.step === "choose_role";

  return (
    <AuthCard
      title={signedInWithoutRole ? "One thing left" : "Make your next move."}
      description={
        signedInWithoutRole
          ? "Your email and mobile are verified. How do you want to use Zevi?"
          : "Good work starts with a connection. Choose how you’d like to get started."
      }
      footer={
        signedInWithoutRole ? undefined : (
          <>
            Already have an account?{" "}
            <Link href={AUTH_ROUTES.login} className="text-foreground underline underline-offset-4">
              Sign in
            </Link>
          </>
        )
      }
    >
      {signedInWithoutRole ? (
        <RoleChooser options={OPTIONS} />
      ) : (
        <div className="space-y-3">
          {OPTIONS.map((option) => (
            <Link
              key={option.role}
              href={option.href}
              className={styles.role}
            >
              <span className={styles.roleIcon} aria-hidden="true">{option.role === "client" ? "↗" : "✳"}</span>
              <div><strong>{option.title}</strong><p>{option.blurb}</p></div>
              <span aria-hidden="true">→</span>
            </Link>
          ))}
        </div>
      )}
    </AuthCard>
  );
}
