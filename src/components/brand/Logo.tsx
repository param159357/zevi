import Link from "next/link";

import { cn } from "@/lib/utils/cn";

/**
 * The Zevi mark: a rounded square holding a single Z stroke. One shape, one
 * colour, readable at 16px — the favicon test is the one that matters.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={cn("size-7 shrink-0", className)}
      aria-hidden="true"
      focusable="false"
    >
      <rect width="32" height="32" rx="8" fill="var(--primary)" />
      <path
        d="M10 10.5h12L10 21.5h12"
        fill="none"
        stroke="#fff"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({
  href = "/",
  className,
  label = "Zevi home",
}: {
  href?: string;
  className?: string;
  label?: string;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      className={cn("inline-flex items-center gap-2.5 text-[19px] font-semibold tracking-tight", className)}
    >
      <LogoMark />
      <span>Zevi</span>
    </Link>
  );
}
