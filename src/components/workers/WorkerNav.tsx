import { NavLinks, type NavItem } from "@/components/NavLinks";
import { WORKER_ROUTES } from "@/lib/constants/workers";

const ITEMS: readonly NavItem[] = [
  { href: WORKER_ROUTES.home, label: "Overview", icon: "home", exact: true },
  { href: WORKER_ROUTES.feed, label: "Find projects", icon: "search" },
  { href: WORKER_ROUTES.optIns, label: "Applications", icon: "inbox" },
  { href: WORKER_ROUTES.work, label: "Active work", icon: "briefcase" },
  { href: WORKER_ROUTES.earnings, label: "Earnings", icon: "wallet" },
  { href: WORKER_ROUTES.samples, label: "Portfolio", icon: "image" },
  { href: WORKER_ROUTES.kyc, label: "Payout details", icon: "id" },
];

/** The freelancer's surfaces (spec §6). */
export function WorkerNav() {
  return <NavLinks items={ITEMS} label="Freelancer workspace" />;
}
