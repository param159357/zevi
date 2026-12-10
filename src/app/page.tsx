import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LandingPage } from "@/components/marketing/LandingPage";
import { AUTH_ROUTES } from "@/lib/constants/auth";

export const metadata: Metadata = {
  title: "Zevi — Hire freelancers for small digital projects",
  description: "Post a slide deck, poster, reel edit or any small digital project. Reviewed freelancers opt in, you choose one, and your payment stays in escrow until you approve the work.",
};

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const { code } = await searchParams;

  // Safety net: if the project's redirect allow list hasn't been widened past
  // the Site URL, Supabase drops the confirmation code here instead of on
  // /auth/callback. Forward it rather than silently losing the confirmation.
  if (code) {
    redirect(`${AUTH_ROUTES.callback}?code=${encodeURIComponent(code)}`);
  }

  return <LandingPage />;
}
