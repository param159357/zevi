import type { ReactNode } from "react";
import { WorkspaceShell } from "@/components/WorkspaceShell";

import { AdminNav } from "@/components/admin/AdminNav";

import { adminCan, requireAnyAdmin } from "@/lib/admin/session";
import { ADMIN_ROUTES } from "@/lib/constants/workers";

/**
 * The console (spec §7). The guard here 404s anyone who is not an admin at all
 * — rather than admitting the route exists — while each page names the
 * permission *it* needs, the `admin_can(...)` policies decide what the queries
 * inside can return, and each decision function re-checks the permission for
 * itself.
 *
 * Membership rather than a specific permission, deliberately. This layout used
 * to demand `review_workers`, which was indistinguishable from the right answer
 * while approvals was the only module and became wrong the moment KYC review
 * landed: the seeded `finance` role holds `manage_payouts` and would have 404'd
 * on the console it exists to use.
 *
 * Single super-admin at launch, but the permission is named at every layer, so
 * a support account that should never see worker PII cannot be given it by
 * accident later.
 */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const context = await requireAnyAdmin();

  // What this account may open. A queue they cannot act on is not a tab — the
  // page would 404 and the nav would have been the thing that lied.
  const [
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
  ] = await Promise.all([
      adminCan("review_workers"),
      adminCan("manage_payouts"),
      adminCan("view_disputes"),
      adminCan("manage_users"),
      adminCan("view_finance"),
      adminCan("view_audit_log"),
      adminCan("resolve_reports"),
      adminCan("manage_categories"),
      adminCan("manage_settings"),
      adminCan("manage_admins"),
    ]);

  return (
    <WorkspaceShell name={context.profile.full_name} label="Admin console" home={ADMIN_ROUTES.home} navigation={<AdminNav
        canReviewWorkers={canReviewWorkers}
        canManagePayouts={canManagePayouts}
        canViewDisputes={canViewDisputes}
        canManageUsers={canManageUsers}
        canViewFinance={canViewFinance}
        canViewAuditLog={canViewAuditLog}
        canResolveReports={canResolveReports}
        canManageCategories={canManageCategories}
        canManageSettings={canManageSettings}
        canManageAdmins={canManageAdmins}
      />}>
      {children}
    </WorkspaceShell>
  );
}
