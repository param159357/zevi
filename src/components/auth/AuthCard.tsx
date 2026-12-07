import type { ReactNode } from "react";
import styles from "./auth.module.css";

export function AuthCard({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className={styles.card}>
      <div className={styles.intro}>
        <h1>{title}</h1>
        {description ? <p className="text-muted text-sm">{description}</p> : null}
      </div>

      {children}

      {footer ? (
        <div className={styles.cardFooter}>{footer}</div>
      ) : null}
    </div>
  );
}
