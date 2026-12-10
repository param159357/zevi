import Link from "next/link";
import type { ReactNode } from "react";

import { Logo } from "@/components/brand/Logo";
import styles from "@/components/auth/auth.module.css";
import { Icon, type IconName } from "@/components/ui/Icon";

const POINTS: { icon: IconName; title: string; body: string }[] = [
  {
    icon: "shield",
    title: "Escrow on every project",
    body: "Clients pay when they hire. The money is released only when the work is approved.",
  },
  {
    icon: "clock",
    title: "Payouts every Tuesday and Friday",
    body: "Freelancers see the exact date their approved earnings will arrive.",
  },
  {
    icon: "scale",
    title: "Fair when it goes wrong",
    body: "One free revision on every project, and disputes decided by a person.",
  },
];

/**
 * Every sign-in, sign-up and verification screen. The form is the page; the
 * panel beside it says, once, what makes Zevi safe to use — then gets out of
 * the way on small screens.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className={styles.shell}>
      <div className={styles.formSide}>
        <header className={styles.topbar}>
          <Logo />
          <Link href="/" className={styles.backLink}>
            <Icon name="arrow-left" className="size-4" />
            Back to site
          </Link>
        </header>
        <main className={styles.main}>{children}</main>
        <footer className={styles.footer}>
          <span>© {new Date().getFullYear()} Zevi</span>
          <nav aria-label="Policies">
            <Link href="/terms">Terms</Link>
            <Link href="/privacy">Privacy</Link>
          </nav>
        </footer>
      </div>

      <aside className={styles.panel} aria-label="Why Zevi">
        <div className={styles.panelInner}>
          <p className={styles.panelKicker}>Zevi</p>
          <h2>A marketplace for small digital projects, with escrow on every job.</h2>
          <ul>
            {POINTS.map((point) => (
              <li key={point.title}>
                <span className={styles.panelIcon}>
                  <Icon name={point.icon} />
                </span>
                <div>
                  <h3>{point.title}</h3>
                  <p>{point.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
