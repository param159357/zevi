"use client";

import Link from "next/link";

import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-6 py-16 text-center">
      <span className="empty-state-art" aria-hidden="true">
        <Icon name="alert" className="size-6" />
      </span>
      <h1 className="text-2xl font-semibold tracking-tight">Something went wrong</h1>
      <p className="text-muted mt-3 mb-7 text-sm leading-relaxed">
        We couldn&apos;t load this page. If you just submitted work or a payment, check its status
        before submitting again.
      </p>
      <Button onClick={reset}>Try again</Button>
      <Link href="/" className="text-muted mt-4 text-sm underline underline-offset-4">
        Go to the homepage
      </Link>
    </div>
  );
}
