"use client";
import { useState } from "react";
import { JobList } from "./JobList";
import type { ClientJobSummary } from "@/lib/jobs/queries";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";

const filters = [
  { key: "all", label: "All projects" },
  { key: "active", label: "Active" },
  { key: "review", label: "Needs review" },
  { key: "draft", label: "Drafts" },
  { key: "completed", label: "Completed" },
] as const;

export function ProjectBrowser({ jobs }: { jobs: ClientJobSummary[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<string>("all");
  if (!jobs.length) return <JobList jobs={jobs} />;
  const visible = jobs.filter(job => {
    const matchesStatus = filter === "all" || (filter === "active" ? ["open", "assigned", "revision_requested", "pending_moderation"].includes(job.status) : filter === "review" ? job.status === "delivered" : job.status === filter);
    return matchesStatus && `${job.title ?? "Untitled"} ${job.categoryName ?? ""}`.toLowerCase().includes(query.trim().toLowerCase());
  });
  return <div className="space-y-4">
    <div className="project-toolbar"><div role="group" aria-label="Filter projects" className="project-filters">{filters.map(item => <button type="button" key={item.key} aria-pressed={filter === item.key} onClick={() => setFilter(item.key)}>{item.label}</button>)}</div>
      <label className="project-search"><span className="sr-only">Search recent projects</span><input type="search" placeholder="Search projects…" value={query} onChange={event => setQuery(event.target.value)} /></label>
    </div>
    <p className="text-muted text-xs" aria-live="polite">Showing {visible.length} of {jobs.length} recent projects</p>
    {visible.length ? <JobList jobs={visible} /> : <div className="space-y-3"><EmptyState title="No matching projects." description="Try a different title, category, or project status." /><Button variant="secondary" onClick={() => { setQuery(""); setFilter("all"); }}>Clear filters</Button></div>}
  </div>;
}
