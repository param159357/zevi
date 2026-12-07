import Link from "next/link";
export default function NotFound() {
  return <main className="mx-auto flex min-h-[75vh] max-w-lg flex-col items-center justify-center px-6 py-16 text-center">
    <Link href="/" className="workspace-brand">✳︎ zevi.</Link>
    <p className="text-muted mt-14 text-xs tracking-widest">404 · PAGE NOT FOUND</p>
    <h1 className="mt-4 text-4xl font-semibold tracking-tight">A little off course.</h1>
    <p className="text-muted mt-4 mb-8 text-sm leading-relaxed">This page may have moved, or you may not have access to it. Let’s get you back to familiar ground.</p>
    <Link href="/" className="action-link">Back to home ↗</Link>
  </main>;
}
