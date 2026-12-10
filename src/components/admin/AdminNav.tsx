import { NavLinks, type NavItem } from "@/components/NavLinks";
import { ADMIN_ROUTES } from "@/lib/constants/workers";

/**
 * The console's modules (spec §7).
 *
 * *Which* tabs exist at all is decided on the server, by the layout, from the
 * account's permissions: a queue whose page would 404 is not shown, so the nav
 * never offers a door that does not open.
 *
 * Home is always here even when nothing else is, because it is the one screen
 * that renders something for every console role — a support account with only
 * `view_disputes` still sees its own queue counted there.
 */
export function AdminNav({
  canReviewWorkers,
  canManagePayouts,
  canViewDisputes,
  canManageUsers,
}: {
  canReviewWorkers: boolean;
  canManagePayouts: boolean;
  canViewDisputes: boolean;
  canManageUsers: boolean;
}) {
  const items: NavItem[] = [
    { href: ADMIN_ROUTES.home, label: "Work queue", icon: "layers", exact: true },
    ...(canViewDisputes ? [{ href: ADMIN_ROUTES.disputes, label: "Disputes", icon: "scale" } as const] : []),
    ...(canReviewWorkers
      ? [{ href: ADMIN_ROUTES.approvals, label: "Freelancer approvals", icon: "check-circle" } as const]
      : []),
    ...(canManageUsers ? [{ href: ADMIN_ROUTES.users, label: "Users", icon: "users" } as const] : []),
    ...(canManagePayouts ? [{ href: ADMIN_ROUTES.payouts, label: "Payouts", icon: "wallet" } as const] : []),
    ...(canManagePayouts ? [{ href: ADMIN_ROUTES.kyc, label: "KYC review", icon: "id" } as const] : []),
  ];

  if (items.length < 2) return null;

  return <NavLinks items={items} label="Console" />;
}
