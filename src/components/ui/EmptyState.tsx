import Link from "next/link";

export function EmptyState({ title, description, href, action }: { title: string; description: string; href?: string; action?: string }) {
  return <div className="empty-state"><span className="empty-state-art" aria-hidden="true">✳︎</span><h3>{title}</h3><p>{description}</p>{href && action ? <Link className="action-link" href={href}>{action} <span aria-hidden="true">↗</span></Link> : null}</div>;
}
