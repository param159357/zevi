import type { Metadata } from "next";

import { ActionForm, INPUT_CLASS } from "@/components/admin/ActionForm";
import { Badge, PageHeader } from "@/components/admin/ConsoleBits";
import { loadSettings, type SettingItem } from "@/lib/admin/console-two";
import { updateSettingAction } from "@/lib/admin/console-two-actions";
import { requireAdmin } from "@/lib/admin/session";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils/format";

export const metadata: Metadata = { title: "Settings · Zevi console" };

/**
 * Platform tunables (`platform_settings`): review windows, limits, retry
 * counts. Each change is type-checked by the database and recorded in the
 * audit log. Commission slabs, tax rates and fees are versioned tables with
 * effective dates and are deliberately not editable here.
 */
export default async function SettingsPage() {
  await requireAdmin("manage_settings");
  const supabase = await createClient();
  const settings = await loadSettings(supabase);

  const groups = new Map<string, SettingItem[]>();
  for (const setting of settings) {
    const group = setting.key.split(".")[0] ?? "other";
    groups.set(group, [...(groups.get(group) ?? []), setting]);
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Settings"
        description="Changes take effect on the next action that reads them. Fees and tax rates are versioned and changed by migration, not here."
      />

      {[...groups.entries()].map(([group, items]) => (
        <section key={group} className="space-y-3">
          <h2 className="capitalize">{group.replaceAll("_", " ")}</h2>
          <ul className="border-border divide-border divide-y rounded-xl border bg-surface">
            {items.map((setting) => (
              <li key={setting.key} className="grid gap-4 md:grid-cols-[1fr_360px]">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <code className="text-xs font-semibold">{setting.key}</code>
                    {setting.isPublic ? <Badge tone="info">public</Badge> : null}
                  </div>
                  <p className="text-muted text-sm">{setting.description}</p>
                  <p className="text-muted text-xs">Last changed {formatDate(setting.updatedAt)}</p>
                </div>
                <ActionForm
                  action={updateSettingAction}
                  submitLabel="Save"
                  noteName="reason"
                  noteLabel="Reason"
                  notePlaceholder="Why this change?"
                  variant="secondary"
                >
                  <input type="hidden" name="key" value={setting.key} />
                  <input type="hidden" name="valueType" value={setting.valueType} />
                  <ValueInput setting={setting} />
                </ActionForm>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function ValueInput({ setting }: { setting: SettingItem }) {
  if (setting.valueType === "bool") {
    return (
      <select name="value" defaultValue={String(setting.value === true)} aria-label="Value" className={INPUT_CLASS}>
        <option value="true">On</option>
        <option value="false">Off</option>
      </select>
    );
  }

  if (setting.valueType === "int") {
    return (
      <input
        name="value"
        type="number"
        step={1}
        required
        aria-label="Value"
        defaultValue={typeof setting.value === "number" ? setting.value : Number(setting.value)}
        className={INPUT_CLASS}
      />
    );
  }

  return (
    <input
      name="value"
      required
      aria-label="Value"
      defaultValue={setting.valueType === "text" && typeof setting.value === "string" ? setting.value : JSON.stringify(setting.value)}
      className={`${INPUT_CLASS} font-mono`}
    />
  );
}
