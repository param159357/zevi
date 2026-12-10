import type { ReactNode } from "react";

import { WorkspaceShell } from "@/components/WorkspaceShell";

import { WorkerNav } from "@/components/workers/WorkerNav";
import { requireRole } from "@/lib/auth/session";

/**
 * Worker surfaces (spec §6). The guard here decides what renders; RLS decides
 * what the queries inside are allowed to return.
 */
export default async function WorkerLayout({ children }: { children: ReactNode }) {
  const context = await requireRole("worker");

  return (
    <WorkspaceShell name={context.profile.display_name ?? context.profile.full_name} label="Freelancer workspace" home="/freelancer" navigation={<WorkerNav />}>
      {children}
    </WorkspaceShell>
  );
}
