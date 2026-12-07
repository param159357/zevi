import Link from "next/link";
import type { ReactNode } from "react";
import styles from "@/components/auth/auth.module.css";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className={styles.shell}>
      <aside className={styles.story} aria-label="Welcome to Zevi">
        <Link href="/" className={styles.brand} aria-label="Zevi home">✳ zevi.</Link>
        <div className={styles.storyContent}>
          <p className={styles.eyebrow}>GOOD PEOPLE. GREAT WORK.</p>
          <h2>Your next<br />great thing<br />starts <em>here.</em></h2>
          <p>A fresh idea. The right talent. A new opportunity.<br />Make room for what comes next.</p>
          <div className={styles.art} aria-hidden="true">
            <div className={styles.orangeCard}><span>MADE TO MAKE A DIFFERENCE</span><strong>Good<br />things<br />ahead. ↗</strong></div>
            <div className={styles.limeCard}>✳<span>LET’S MAKE IT HAPPEN</span></div>
            <div className={styles.artLabel}>Your ambition. Your people.</div>
          </div>
        </div>
        <p className={styles.storyFooter}>Independent minds. Shared possibilities.</p>
      </aside>
      <div className={styles.formSide}>
        <header className={styles.topbar}>
          <Link href="/" className={styles.mobileBrand}>✳ zevi.</Link>
          <Link href="/">Back to home <span aria-hidden="true">↗</span></Link>
        </header>
        <main className={styles.main}>{children}</main>
        <footer className={styles.footer}>One place to find talent. One place to find your next project.</footer>
      </div>
    </div>
  );
}
