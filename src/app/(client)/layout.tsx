import type { ReactNode } from "react";

import { WorkspaceShell } from "@/components/WorkspaceShell";
import { ClientNav } from "@/components/ClientNav";
import { requireRole } from "@/lib/auth/session";

/**
 * Client surfaces (spec §5). The guard here decides what renders; RLS decides
 * what the queries inside are allowed to return.
 */
export default async function ClientLayout({ children }: { children: ReactNode }) {
  const context = await requireRole("client");

  return (
    <WorkspaceShell name={context.profile.display_name ?? context.profile.full_name} label="Client workspace" home="/dashboard" navigation={<ClientNav />}>
      {children}
    </WorkspaceShell>
  );
}
