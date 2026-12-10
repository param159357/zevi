import Link from "next/link";

import { Logo } from "@/components/brand/Logo";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[80vh] max-w-md flex-col items-center justify-center px-6 py-16 text-center">
      <Logo />
      <p className="text-muted mt-12 text-sm font-medium">Error 404</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Page not found</h1>
      <p className="text-muted mt-3 mb-8 text-sm leading-relaxed">
        The page may have moved, or you may not have access to it.
      </p>
      <Link href="/" className="action-link">
        Go to the homepage
      </Link>
    </main>
  );
}
