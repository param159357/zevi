import Link from "next/link";
import type { ReactNode } from "react";

import { AppHeader } from "@/components/AppHeader";
import { Logo } from "@/components/brand/Logo";
import { Icon } from "@/components/ui/Icon";
import { SUPPORT_EMAIL } from "@/lib/constants/email";

/**
 * The frame every signed-in screen sits in: a fixed sidebar for wayfinding,
 * a slim top bar for who is signed in, and a centred content column. The
 * navigation itself is passed in, because which links exist is decided by
 * each route group's layout (and, in the console, by permissions).
 */
export function WorkspaceShell({
  name,
  label,
  home,
  navigation,
  children,
}: {
  name: string;
  label: string;
  home: string;
  navigation: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="workspace">
      <a href="#workspace-main" className="workspace-skip">
        Skip to content
      </a>
      <aside className="workspace-sidebar">
        <Logo href={home} className="workspace-brand" label="Zevi workspace home" />
        <p className="workspace-label">{label}</p>
        {navigation}
        <div className="workspace-sidebar-foot">
          <a href={`mailto:${SUPPORT_EMAIL}`}>
            <Icon name="help" />
            Help &amp; support
          </a>
          <Link href="/terms">
            <Icon name="file" />
            Terms &amp; policies
          </Link>
        </div>
      </aside>
      <div className="workspace-body">
        <AppHeader name={name} home={home} label={label} />
        <main id="workspace-main" tabIndex={-1} className="workspace-main">
          {children}
        </main>
        <footer className="workspace-footer">
          <span>© {new Date().getFullYear()} Zevi</span>
          <nav aria-label="Policies">
            <Link href="/terms">Terms</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/refunds">Refunds</Link>
          </nav>
        </footer>
      </div>
    </div>
  );
}
