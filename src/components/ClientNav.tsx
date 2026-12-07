"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function ClientNav() {
  const path = usePathname();
  return <nav aria-label="Client workspace"><ul className="workspace-links">
    {[{ href: "/dashboard", label: "Overview", icon: "◫", active: path === "/dashboard" || path.startsWith("/review") || path.startsWith("/shortlist") }, { href: "/post", label: "Post a project", icon: "+", active: path.startsWith("/post") }].map(link => (
      <li key={link.href}><Link href={link.href} aria-current={link.active ? "page" : undefined}><span aria-hidden="true">{link.icon}</span>{link.label}</Link></li>
    ))}
  </ul></nav>;
}
