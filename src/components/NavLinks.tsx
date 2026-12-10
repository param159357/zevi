"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Icon, type IconName } from "@/components/ui/Icon";

export type NavItem = {
  href: string;
  label: string;
  icon: IconName;
  /** Extra path prefixes that should light this item (a review page under Overview). */
  alsoMatches?: readonly string[];
  /** Match the href exactly rather than as a prefix — for a section's home. */
  exact?: boolean;
};

/**
 * The sidebar's links. A Client Component only because marking the current
 * page needs the pathname; every destination re-checks who is asking, so this
 * is wayfinding, not access control.
 */
export function NavLinks({ items, label }: { items: readonly NavItem[]; label: string }) {
  const pathname = usePathname();

  const isActive = (item: NavItem) => {
    const own = item.exact
      ? pathname === item.href
      : pathname === item.href || pathname.startsWith(`${item.href}/`);
    return own || (item.alsoMatches ?? []).some((prefix) => pathname.startsWith(prefix));
  };

  return (
    <nav aria-label={label}>
      <ul className="workspace-links">
        {items.map((item) => (
          <li key={item.href}>
            <Link href={item.href} aria-current={isActive(item) ? "page" : undefined}>
              <Icon name={item.icon} />
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
