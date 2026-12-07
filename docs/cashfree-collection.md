# Cashfree collection — current stage

Only payment collection is included in this change. Checkout now uses Cashfree;
Razorpay remains for historical callbacks, historical refunds and the existing
identity-verification integration. Cashfree refunds and freelancer payouts need
separate implementation and approval.

## Configuration

Add these to `.env.local`, using the **Payment Gateway sandbox** credentials:

```dotenv
CASHFREE_ENV=sandbox
CASHFREE_APP_ID=
CASHFREE_SECRET_KEY=
NEXT_PUBLIC_SITE_URL=http://127.0.0.1:3000
```

Keep credentials out of source control. The two keys are server-only. Restart
the development server after changing configuration if it does not reload it.
This stage deliberately supports sandbox only. Changing `CASHFREE_ENV` to
`production` disables checkout; the API client is pinned to the sandbox host.

Configure Cashfree's `PAYMENT_SUCCESS_WEBHOOK` to a reachable HTTPS URL ending
in `/api/webhooks/cashfree`. Localhost cannot receive callbacks from Cashfree.
Use an explicitly configured development tunnel or a staging site for that test.
Allowlist the checkout site as required in the Cashfree dashboard. The return URL
uses `NEXT_PUBLIC_SITE_URL` and must point to the same site used for signing in.

## Behaviour and boundaries

- A database transaction reserves a payment and its deterministic Cashfree order
  reference before contacting the provider. A reopened checkout reuses it,
  including after a timeout or more than 15 minutes.
- Another worker/order cannot replace an unresolved payment on the same job.
- Cashfree order creation uses the payment UUID as its idempotency key.
- Modal completion, modal closure and the return screen all check payment status
  on the server. The client cannot submit an amount, successful status or worker
  identity as proof of payment.
- Confirmation verifies ownership, order, currency, amount and `SUCCESS` against
  Cashfree's APIs. Pending/uncertain results offer a status check.
- Signed webhooks use HMAC-SHA256 over timestamp plus the unmodified request body.
  Replays are safe through the same transactional settlement function. Failed
  attempts never fail an entire order or undo a success.
- Assignment, escrow and balanced ledger entries commit together. Duplicate
  confirmations reuse the assignment. Signed-in users cannot call the underlying
  assignment RPC directly.
- The legacy refund queue excludes Cashfree payments. It must not send Cashfree
  payment IDs to Razorpay. Cashfree refunds are **not implemented** in this stage.
- Provider fees are not guessed from the old Razorpay estimate. Cashfree rows
  have `gateway_cost_recorded=false`; actual fee reconciliation is still needed
  before real-money operation. Sandbox ledger balances do not imply reconciled
  provider costs.
- Expired/terminated sessions stay reserved for support reconciliation. There is
  intentionally no automatic replacement order while late-payment handling is
  unresolved. A self-service cancellation/replacement flow is still needed.
- If a worker becomes unavailable or a job changes before payment confirmation,
  settlement can remain pending. The UI says not to pay again and webhooks retry;
  refund/reconciliation handling for those cases is part of subsequent work.

## Verification performed

- 408 automated tests pass, including 53 Cashfree cases for exact amount checks,
  provider reference checks, signatures, lost-response recovery, authorization,
  pending payments and webhook failures.
- TypeScript and lint checks on changed payment files pass.
- Migration `20260927132703_cashfree_collection.sql` is applied to linked Supabase.
- Transactional SQL tests passed before and after installation: stale reservation
  reuse, blocked legacy replacement, wrong owner/amount rejection, repeated
  settlement, one assignment/event/escrow, and a balanced ledger. All synthetic
  users/jobs/payments were rolled back.
- Cashfree's actual sandbox Create Order request returned HTTP 400 with
  `payment_gateway_inactive`. A provider checkout/payment has **not** passed yet.
  Test keys are appropriate; the account's Payment Gateway activation must be
  resolved before that validation can finish.
- Supabase's security advisor reports existing project warnings outside this
  payment change. This is not a whole-platform security clearance.

## Repeat checks

```bash
npm test
npx tsc --noEmit --incremental false
node scripts/check-cashfree-migration.cjs --installed
npx supabase db query --linked --file supabase/cashfree-migration-check.sql
node scripts/cashfree-sandbox-smoke.cjs
```

The SQL runner always rolls back fixtures. Omit `--installed` only when testing
the migration against a database where it has not been applied. The provider
smoke script creates a ₹1 sandbox order and checks reuse/readback; it does not
pay it, send a refund or move real money.

Before approving this stage as fully verified, complete a sandbox checkout,
confirm one assignment after both the browser and webhook return, retry a
declined attempt, close the modal during processing, reload the return screen,
and verify duplicate signed callbacks do not create extra ledger entries.

Official references:
[hosted checkout](https://www.cashfree.com/docs/payments/online/web/redirect),
[Create Order](https://www.cashfree.com/docs/api-reference/payments/latest/orders/create-order),
[payment lookup](https://www.cashfree.com/docs/api-reference/payments/latest/payments/get-payments-for-an-order),
[webhook verification](https://www.cashfree.com/docs/payments/online/webhooks/signature-verification).
