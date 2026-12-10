"use client";

import { useState, type ComponentProps } from "react";
import { TextField } from "@/components/ui/TextField";
import styles from "./auth.module.css";

export function PasswordField(props: Omit<ComponentProps<typeof TextField>, "type" | "suffix">) {
  const [visible, setVisible] = useState(false);
  return (
    <TextField {...props} type={visible ? "text" : "password"} suffix={
      <button type="button" className={styles.passwordToggle} aria-label={visible ? "Hide password" : "Show password"} aria-controls={props.name} aria-pressed={visible} onClick={() => setVisible(!visible)}>
        {visible ? "Hide" : "Show"}
      </button>
    } />
  );
}
