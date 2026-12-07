import type { Metadata } from "next";
import Link from "next/link";

import { AuthCard } from "@/components/auth/AuthCard";
import { SignupForm } from "@/components/auth/SignupForm";
import { redirectSignedInAway } from "@/lib/auth/session";
import { AUTH_ROUTES } from "@/lib/constants/auth";

export const metadata: Metadata = { title: "Post work on Zevi" };

export default async function ClientSignupPage() {
  await redirectSignedInAway();

  return (
    <AuthCard
      title="Bring your ideas to life."
      description="Posting a job is free. You only pay when you pick someone."
      footer={
        <>
          Want to do the work instead?{" "}
          <Link
            href={AUTH_ROUTES.signupWorker}
            className="text-foreground underline underline-offset-4"
          >
            Join as a freelancer
          </Link>
        </>
      }
    >
      <SignupForm role="client" />
      <p className="mt-5 text-sm text-muted">Already a member? <Link href={AUTH_ROUTES.login} className="font-medium underline underline-offset-4">Sign in</Link></p>
    </AuthCard>
  );
}
