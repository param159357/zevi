export function WorkspaceLoading() {
  return <div role="status" aria-label="Loading your workspace" className="space-y-6">
    <span className="sr-only">Loading your workspace…</span>
    <div aria-hidden="true" className="space-y-6 motion-safe:animate-pulse">
      <div className="h-40 rounded-2xl bg-surface-muted" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">{[0,1,2,3].map(item => <div key={item} className="h-24 rounded-xl border border-border bg-surface" />)}</div>
      <div className="h-64 rounded-2xl border border-border bg-surface" />
    </div>
  </div>;
}
