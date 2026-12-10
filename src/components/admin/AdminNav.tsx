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
  canViewFinance,
  canViewAuditLog,
  canResolveReports,
  canManageCategories,
  canManageSettings,
  canManageAdmins,
}: {
  canReviewWorkers: boolean;
  canManagePayouts: boolean;
  canViewDisputes: boolean;
  canManageUsers: boolean;
  canViewFinance: boolean;
  canViewAuditLog: boolean;
  canResolveReports: boolean;
  canManageCategories: boolean;
  canManageSettings: boolean;
  canManageAdmins: boolean;
}) {
  const items: NavItem[] = [
    { href: ADMIN_ROUTES.home, label: "Work queue", icon: "layers", exact: true },
    { href: ADMIN_ROUTES.projects, label: "Projects", icon: "briefcase" },
    ...(canManageUsers ? [{ href: ADMIN_ROUTES.moderation, label: "Moderation", icon: "shield" } as const] : []),
    ...(canViewDisputes ? [{ href: ADMIN_ROUTES.disputes, label: "Disputes", icon: "scale" } as const] : []),
    ...(canResolveReports ? [{ href: ADMIN_ROUTES.reports, label: "Reports", icon: "alert" } as const] : []),
    ...(canReviewWorkers
      ? [{ href: ADMIN_ROUTES.approvals, label: "Freelancer approvals", icon: "check-circle" } as const]
      : []),
    ...(canManageUsers ? [{ href: ADMIN_ROUTES.users, label: "Users", icon: "users" } as const] : []),
    ...(canManagePayouts ? [{ href: ADMIN_ROUTES.payouts, label: "Payouts", icon: "wallet" } as const] : []),
    ...(canManagePayouts ? [{ href: ADMIN_ROUTES.kyc, label: "KYC review", icon: "id" } as const] : []),
    ...(canManagePayouts ? [{ href: ADMIN_ROUTES.refunds, label: "Refunds", icon: "arrow-left" } as const] : []),
    ...(canViewFinance ? [{ href: ADMIN_ROUTES.finance, label: "Transactions", icon: "scale" } as const] : []),
    { href: ADMIN_ROUTES.analytics, label: "Analytics", icon: "layers" },
    ...(canManageCategories ? [{ href: ADMIN_ROUTES.categories, label: "Categories", icon: "image" } as const] : []),
    ...(canManageUsers ? [{ href: ADMIN_ROUTES.email, label: "Email health", icon: "inbox" } as const] : []),
    ...(canManageSettings ? [{ href: ADMIN_ROUTES.settings, label: "Settings", icon: "sparkle-off" } as const] : []),
    ...(canManageAdmins ? [{ href: ADMIN_ROUTES.team, label: "Team", icon: "users" } as const] : []),
    ...(canViewAuditLog ? [{ href: ADMIN_ROUTES.audit, label: "Audit log", icon: "file" } as const] : []),
  ];

  return <NavLinks items={items} label="Console" />;
}
