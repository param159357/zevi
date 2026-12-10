import { NavLinks, type NavItem } from "@/components/NavLinks";

const ITEMS: readonly NavItem[] = [
  {
    href: "/dashboard",
    label: "Projects",
    icon: "briefcase",
    exact: true,
    alsoMatches: ["/review", "/shortlist"],
  },
  { href: "/post", label: "Post a project", icon: "plus" },
];

export function ClientNav() {
  return <NavLinks items={ITEMS} label="Client workspace" />;
}
