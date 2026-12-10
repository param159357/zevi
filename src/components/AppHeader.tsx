import Link from "next/link";

import { SignOutButton } from "@/components/auth/SignOutButton";

export function AppHeader({
  name,
  home = "/",
  label = "Your workspace",
}: {
  name: string;
  home?: string;
  label?: string;
}) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <header className="workspace-header">
      <Link href={home} className="workspace-header-label">
        {label}
      </Link>
      <div className="workspace-account">
        <span className="workspace-avatar" aria-hidden="true">
          {initials || "Z"}
        </span>
        <span className="workspace-name">{name}</span>
        <SignOutButton />
      </div>
    </header>
  );
}
