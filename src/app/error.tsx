"use client";
import Link from "next/link";
import { Button } from "@/components/ui/Button";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-6 py-16 text-center">
    <span className="empty-state-art" aria-hidden="true">↻</span>
    <h1 className="text-3xl font-semibold tracking-tight">Let’s try that again.</h1>
    <p className="text-muted mt-4 mb-7 text-sm leading-relaxed">We couldn’t load this page. If you just submitted work or a payment, check its status before submitting again.</p>
    <Button onClick={reset}>Reload this page</Button>
    <Link href="/" className="text-muted mt-5 text-sm underline underline-offset-4">Back to home</Link>
  </div>;
}
