import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AuthCard } from "@/components/auth/AuthCard";
import { RoleChooser, type RoleOption } from "@/components/auth/RoleChooser";
import { destinationFor, getAuthContext } from "@/lib/auth/session";
import { AUTH_ROUTES } from "@/lib/constants/auth";
import styles from "@/components/auth/auth.module.css";
import { Icon } from "@/components/ui/Icon";

export const metadata: Metadata = { title: "Join Zevi" };

const OPTIONS: Array<RoleOption & { href: string }> = [
  {
    role: "client",
    title: "I want to hire",
    blurb: "Post a job, pick from a shortlist, pay only once you've chosen someone.",
    href: AUTH_ROUTES.signupClient,
  },
  {
    role: "worker",
    title: "I want to work as a freelancer",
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
      title={signedInWithoutRole ? "One more step" : "Create your account"}
      description={
        signedInWithoutRole
          ? "Your email and mobile are verified. How do you want to use Zevi?"
          : "Choose how you want to use Zevi. You can do both later with the same account."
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
              <span className={styles.roleIcon} aria-hidden="true">
                <Icon name={option.role === "client" ? "briefcase" : "image"} />
              </span>
              <div>
                <strong>{option.title}</strong>
                <p>{option.blurb}</p>
              </div>
              <Icon name="arrow-right" className={styles.roleArrow} />
            </Link>
          ))}
        </div>
      )}
    </AuthCard>
  );
}
