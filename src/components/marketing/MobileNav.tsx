"use client";

import { useRef } from "react";
import Link from "next/link";

import { Icon } from "@/components/ui/Icon";
import { AUTH_ROUTES } from "@/lib/constants/auth";

import styles from "./landing.module.css";

const LINKS = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#pricing", label: "Pricing" },
  { href: "#protection", label: "Protection" },
  { href: "#freelancers", label: "For freelancers" },
  { href: "#faq", label: "FAQ" },
];

export function MobileNav() {
  const menu = useRef<HTMLDetailsElement>(null);

  return (
    <details
      ref={menu}
      className={styles.mobileMenu}
      onKeyDown={(event) => {
        if (event.key === "Escape" && menu.current) {
          menu.current.open = false;
          menu.current.querySelector("summary")?.focus();
        }
      }}
    >
      <summary aria-label="Open menu">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </summary>
      <nav
        aria-label="Mobile"
        onClick={(event) => {
          if (event.target instanceof Element && event.target.closest("a") && menu.current) {
            menu.current.open = false;
          }
        }}
      >
        {LINKS.map((link) => (
          <a key={link.href} href={link.href}>
            {link.label}
          </a>
        ))}
        <span className={styles.mobileMenuDivider} />
        <Link href={AUTH_ROUTES.login}>Log in</Link>
        <Link href={AUTH_ROUTES.signupClient}>
          Post a project <Icon name="arrow-right" className="inline size-4 align-[-3px]" />
        </Link>
      </nav>
    </details>
  );
}
