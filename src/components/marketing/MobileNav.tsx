"use client";

import { useRef } from "react";
import Link from "next/link";
import { AUTH_ROUTES } from "@/lib/constants/auth";
import styles from "./landing.module.css";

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
      <summary aria-label="Toggle navigation"><span /><span /></summary>
      <nav
        aria-label="Mobile navigation"
        onClick={(event) => {
          if (event.target instanceof Element && event.target.closest("a") && menu.current) {
            menu.current.open = false;
          }
        }}
      >
        <a href="#explore">Explore skills</a>
        <a href="#how-it-works">How it works</a>
        <a href="#for-talent">For freelancers</a>
        <Link href={AUTH_ROUTES.login}>Log in</Link>
        <Link href={AUTH_ROUTES.signup}>Get started ↗</Link>
      </nav>
    </details>
  );
}
