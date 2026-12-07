import Link from "next/link";
import type { ReactNode } from "react";
import { AppHeader } from "@/components/AppHeader";

export function WorkspaceShell({ name, label, home, navigation, children }: {
  name: string; label: string; home: string; navigation: ReactNode; children: ReactNode;
}) {
  return (
    <div className="workspace">
      <a href="#workspace-main" className="workspace-skip">Skip to content</a>
      <aside className="workspace-sidebar">
        <Link href={home} className="workspace-brand" aria-label="Zevi workspace home"><span aria-hidden="true">✳︎</span> zevi.</Link>
        <p className="workspace-label">{label}</p>
        {navigation}
        <div className="workspace-sidebar-note"><span aria-hidden="true">✳︎</span><p>Good people.<br /><strong>Great work.</strong></p><Link href="/">Explore Zevi ↗</Link></div>
      </aside>
      <div className="workspace-body">
        <AppHeader name={name} home={home} label={label} />
        <main id="workspace-main" tabIndex={-1} className="workspace-main">{children}</main>
        <footer className="workspace-footer"><span>© {new Date().getFullYear()} Zevi</span><span>Made for what’s next.</span></footer>
      </div>
    </div>
  );
}
