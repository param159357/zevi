"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { WORKER_ROUTES } from "@/lib/constants/workers";


const LINKS = [
  { href: WORKER_ROUTES.home, label: "Overview" },
  { href: WORKER_ROUTES.feed, label: "Find projects" },
  { href: WORKER_ROUTES.optIns, label: "My opt-ins" },
  { href: WORKER_ROUTES.work, label: "Your work" },
  { href: WORKER_ROUTES.earnings, label: "Earnings" },
  { href: WORKER_ROUTES.samples, label: "Portfolio" },
] as const;

/**
 * The worker's surfaces. A Client Component only because marking the
 * current one needs the pathname — everything it renders is a plain link.
 *
 * Every destination re-checks who is asking; this is wayfinding, not access.
 */
export function WorkerNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Worker" >
      <ul className="workspace-links">
        {LINKS.map((link) => {
          // `/worker` is the prefix of every other route, so it matches exactly
          // and the rest match their subtrees — a brief keeps "Jobs" lit.
          const active =
            link.href === WORKER_ROUTES.home
              ? pathname === link.href
              : pathname.startsWith(link.href);

          return (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={active ? "page" : undefined}

              >
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
