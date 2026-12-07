# Zevi

A marketplace connecting clients and independent talent for digital projects.

See [SPEC.md](SPEC.md) for the product specification and [CLAUDE.md](CLAUDE.md)
for stack, structure, and coding conventions.

## Getting started

```bash
cp .env.example .env.local   # fill in your Supabase project values
npm install
npm run dev
```

Open http://localhost:3000.

## Stack

Next.js 15 (App Router) · TypeScript · Tailwind CSS v4 · Supabase · Vercel

## Status

Onboarding, posting, matching, Razorpay checkout into escrow, delivery,
revisions, auto-accept, cancellations, disputes, refunds, KYC, blind ratings
and the payout batch are implemented. Freelancer disbursement and project chat
are the main gaps before launch. Direction and roadmap:
[docs/product.md](docs/product.md).
