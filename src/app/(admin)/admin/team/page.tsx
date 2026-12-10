import type { Metadata } from "next";

import { ActionForm, Field, INPUT_CLASS } from "@/components/admin/ActionForm";
import { Badge, PageHeader } from "@/components/admin/ConsoleBits";
import { loadTeam } from "@/lib/admin/console-two";
import { setMemberAction } from "@/lib/admin/console-two-actions";
import { requireAdmin } from "@/lib/admin/session";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils/format";

export const metadata: Metadata = { title: "Team · Zevi console" };

/**
 * Who can open the console, and with which role (spec §7: "build roles now —
 * support staff who see disputes but can't touch payouts"). Replaces adding
 * people through the SQL editor. Nobody can change their own access, and the
 * last active super admin cannot be removed.
 */
export default async function TeamPage() {
  const context = await requireAdmin("manage_admins");
  const supabase = await createClient();
  const { members, roles } = await loadTeam(supabase);

  return (
    <div className="space-y-8">
      <PageHeader title="Team" description={`${members.filter((m) => m.isActive).length} active console members.`} />

      <div className="border-border overflow-x-auto rounded-xl border bg-surface">
        <table>
          <thead>
            <tr>
              <th>Person</th>
              <th>Role</th>
              <th>Status</th>
              <th>Since</th>
            </tr>
          </thead>
          <tbody>
            {members.map((member) => (
              <tr key={member.profileId}>
                <td>
                  <p className="font-medium">
                    {member.fullName}
                    {member.profileId === context.user.id ? <span className="text-muted font-normal"> (you)</span> : null}
                  </p>
                  <p className="text-muted text-xs">{member.email}</p>
                </td>
                <td>{member.roleName}</td>
                <td>
                  <Badge tone={member.isActive ? "good" : "neutral"}>{member.isActive ? "Active" : "Removed"}</Badge>
                </td>
                <td className="text-muted whitespace-nowrap">{formatDate(member.grantedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <div className="border-border space-y-3 rounded-xl border bg-surface p-5">
          <h2>Add someone or change a role</h2>
          <p className="text-muted text-sm">They need a Zevi account first. Use the email they signed up with.</p>
          <ActionForm action={setMemberAction} submitLabel="Save access" noteName="reason" noteLabel="Reason" notePlaceholder="e.g. Hired for support">
            <input type="hidden" name="active" value="true" />
            <Field label="Email">
              <input name="email" type="email" required className={INPUT_CLASS} />
            </Field>
            <Field label="Role">
              <select name="roleCode" required defaultValue="" className={INPUT_CLASS}>
                <option value="" disabled>
                  Choose a role
                </option>
                {roles.map((role) => (
                  <option key={role.code} value={role.code}>
                    {role.name}
                  </option>
                ))}
              </select>
            </Field>
          </ActionForm>
        </div>

        <div className="border-border space-y-3 rounded-xl border bg-surface p-5">
          <h2>Remove someone</h2>
          <p className="text-muted text-sm">They keep their Zevi account and lose console access immediately.</p>
          <ActionForm
            action={setMemberAction}
            submitLabel="Remove access"
            noteName="reason"
            noteLabel="Reason"
            notePlaceholder="e.g. Left the team"
            variant="secondary"
          >
            <input type="hidden" name="active" value="false" />
            <input type="hidden" name="roleCode" value={roles.find((role) => !role.isSuper)?.code ?? roles[0]?.code ?? ""} />
            <Field label="Email">
              <input name="email" type="email" required className={INPUT_CLASS} />
            </Field>
          </ActionForm>
        </div>
      </section>

      <section className="space-y-3">
        <h2>What each role can do</h2>
        <ul className="grid gap-3 md:grid-cols-2">
          {roles.map((role) => (
            <li key={role.code} className="border-border rounded-xl border bg-surface p-4">
              <p className="font-medium">{role.name}</p>
              {role.description ? <p className="text-muted text-sm">{role.description}</p> : null}
              <p className="text-muted mt-2 text-xs">
                {role.isSuper ? "Every permission" : role.permissions.map((perm) => perm.replaceAll("_", " ")).join(" · ")}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
