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

Core workflows are implemented, including onboarding, posting, matching, payment collection, delivery, revisions, disputes and refunds. They are not yet a complete, verified marketplace: freelancer disbursement, project messaging and ratings remain important gaps.

The UI has been refreshed across the public and signed-in areas.

See the [proposed marketplace rulebook](docs/marketplace-rulebook.md) and [step-by-step upgrade plan](docs/marketplace-upgrade-plan.md). The current approved change is Cashfree payment collection, implemented for sandbox use. Provider checkout validation is blocked by Cashfree's `payment_gateway_inactive` response. See [setup and verification status](docs/cashfree-collection.md). Refunds and freelancer payouts remain separate approval steps.
