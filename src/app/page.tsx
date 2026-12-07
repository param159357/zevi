import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LandingPage } from "@/components/marketing/LandingPage";
import { AUTH_ROUTES } from "@/lib/constants/auth";

export const metadata: Metadata = {
  title: "Zevi — Good people. Great work.",
  description: "Bring your next idea to life with independent talent. Discover creative skills, find work that fits, and build something great together on Zevi.",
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
