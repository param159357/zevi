import type { Metadata } from "next";

import { ActionForm, Field, INPUT_CLASS } from "@/components/admin/ActionForm";
import { Badge, PageHeader } from "@/components/admin/ConsoleBits";
import { loadCategories, type CategoryItem } from "@/lib/admin/console-two";
import { saveCategoryAction } from "@/lib/admin/console-two-actions";
import { requireAdmin } from "@/lib/admin/session";
import { createClient } from "@/lib/supabase/server";
import { formatPaiseCompact } from "@/lib/utils/money";

export const metadata: Metadata = { title: "Categories · Zevi console" };

const STATUS_HELP: Record<string, string> = {
  active: "Live: clients can post in it and freelancers can apply to it.",
  hidden: "Not offered for new jobs, but existing jobs and freelancers keep it.",
  retired: "Closed for good. Kept for history, since jobs and ratings refer to it.",
};

/**
 * Spec §7's Categories module: add, rename, retire, with volume and average
 * price beside each. Categories are never deleted, because jobs, samples and
 * per-category ratings refer to them.
 */
export default async function CategoriesPage() {
  await requireAdmin("manage_categories");
  const supabase = await createClient();
  const categories = await loadCategories(supabase);

  return (
    <div className="space-y-8">
      <PageHeader title="Categories" description={`${categories.filter((c) => c.status === "active").length} live of ${categories.length}.`} />

      <div className="border-border overflow-x-auto rounded-xl border bg-surface">
        <table>
          <thead>
            <tr>
              <th>Category</th>
              <th>Status</th>
              <th>Samples</th>
              <th>Completed jobs</th>
              <th>Average budget</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((category) => (
              <tr key={category.id}>
                <td>
                  <p className="font-medium">{category.name}</p>
                  <p className="text-muted text-xs">/{category.slug}</p>
                </td>
                <td>
                  <Badge tone={category.status === "active" ? "good" : category.status === "hidden" ? "warn" : "neutral"}>
                    {category.status}
                  </Badge>
                </td>
                <td>
                  {category.sampleMin}–{category.sampleMax}
                </td>
                <td className="tabular-nums">{category.jobsCompleted}</td>
                <td className="tabular-nums">
                  {category.averageBudgetPaise !== null ? formatPaiseCompact(category.averageBudgetPaise) : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="space-y-3">
        <h2>Edit a category</h2>
        <div className="space-y-2">
          {categories.map((category) => (
            <details key={category.id} className="border-border rounded-xl border bg-surface">
              <summary className="cursor-pointer px-5 py-3 text-sm font-medium">{category.name}</summary>
              <div className="border-border border-t p-5">
                <CategoryForm category={category} />
              </div>
            </details>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2>Add a category</h2>
        <div className="border-border rounded-xl border bg-surface p-5">
          <CategoryForm category={null} />
        </div>
      </section>
    </div>
  );
}

function CategoryForm({ category }: { category: CategoryItem | null }) {
  return (
    <ActionForm
      action={saveCategoryAction}
      submitLabel={category ? "Save changes" : "Add category"}
      noteName="reason"
      noteLabel="Reason for the audit log"
      notePlaceholder={category ? "e.g. Renamed to match what clients search for" : "e.g. Launching motion graphics"}
      className="grid gap-4 sm:grid-cols-2"
    >
      <input type="hidden" name="categoryId" value={category?.id ?? ""} />
      <Field label="Name">
        <input name="name" required maxLength={60} defaultValue={category?.name ?? ""} className={INPUT_CLASS} />
      </Field>
      <Field label="URL name" hint="Lowercase letters, numbers and hyphens">
        <input
          name="slug"
          required
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
          defaultValue={category?.slug ?? ""}
          className={INPUT_CLASS}
        />
      </Field>
      <div className="sm:col-span-2">
        <Field label="Description">
          <input name="description" defaultValue={category?.description ?? ""} className={INPUT_CLASS} />
        </Field>
      </div>
      <Field label="Status" hint={STATUS_HELP[category?.status ?? "active"]}>
        <select name="status" defaultValue={category?.status ?? "active"} className={INPUT_CLASS}>
          <option value="active">Active</option>
          <option value="hidden">Hidden</option>
          <option value="retired">Retired</option>
        </select>
      </Field>
      <Field label="Display order">
        <input name="position" type="number" min={0} defaultValue={category?.position ?? 0} className={INPUT_CLASS} />
      </Field>
      <Field label="Minimum samples">
        <input name="sampleMin" type="number" min={1} max={20} required defaultValue={category?.sampleMin ?? 3} className={INPUT_CLASS} />
      </Field>
      <Field label="Maximum samples">
        <input name="sampleMax" type="number" min={1} max={20} required defaultValue={category?.sampleMax ?? 6} className={INPUT_CLASS} />
      </Field>
    </ActionForm>
  );
}
