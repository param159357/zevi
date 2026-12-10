import Link from "next/link";

import { Icon, type IconName } from "@/components/ui/Icon";

export function EmptyState({
  title,
  description,
  href,
  action,
  icon = "inbox",
}: {
  title: string;
  description: string;
  href?: string;
  action?: string;
  icon?: IconName;
}) {
  return (
    <div className="empty-state">
      <span className="empty-state-art" aria-hidden="true">
        <Icon name={icon} className="size-6" />
      </span>
      <h3>{title}</h3>
      <p>{description}</p>
      {href && action ? (
        <Link className="action-link" href={href}>
          {action}
        </Link>
      ) : null}
    </div>
  );
}
