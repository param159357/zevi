# Zevi — product direction and roadmap

Owner decision, 2026-12-07: full authority to set direction. This file replaces
`docs/marketplace-upgrade-plan.md` (its one-step-per-approval gate no longer
applies) and `docs/marketplace-rulebook.md` (kept as background). SPEC.md stays
the detailed rulebook; where this file disagrees with it, this file wins.

## Positioning

**India's fairest marketplace for digital work, at any size.** Projects start
at ₹149 and have no upper limit. Owner decision (2026-12-10): never describe
Zevi as being for "small" work, because it suggests that is all it does. The
low entry price is a fact we state, not our identity. The launch strategy can
still start where big platforms are weakest (₹300–₹5,000 jobs) without saying
so in the product.

## What the market says (December 2026 research)

| Finding | What it means for Zevi |
|---|---|
| Fiverr keeps a flat 20% of every order; Upwork's freelancer fee is 0–15% per contract (about 10–13% in practice), plus a client fee and paid "Connects" to apply | Our 3.5–6% freelancer fee and free applying are a headline, not a footnote. Say it on the landing page. |
| Late payment is freelancers' most-reported pain: 71% of creative freelancers in one survey; payment delays ranked first (47%) in another | Escrow at hire plus a fixed Tue/Fri payout calendar is the strongest promise we can make. **Disbursement must ship before launch.** |
| Finding work is the hardest part (62% in the freelancermap 2026 survey); a third of freelancers report being ghosted | Inbound work, no bidding, and a shortlist that shows every opt-in to the client. Ghosting is answered by auto-accept. |
| Indian freelance-platform growth is forecast at roughly 19% a year to 2031. India is called either the largest or second-largest freelancer market | Big enough to win on trust and price without going global first. |
| Zero-commission rivals (Contra) struggle with thin job volume | Liquidity beats features. Follow spec §17: two categories, workers recruited before clients, manual matching in month one. |

Sources: selfemployed.com, bestjobsearchapps.com, jobbers.io (fee comparisons —
jobbers sells a rival, treat as indicative); Runa gig-worker report, PYMNTS,
freelancermap 2026 survey (pain points); Grand View Research, Mordor
Intelligence, xflowpay (market size). Check fees against the platforms' own
help pages before quoting them publicly.

## The four promises (on the landing page, enforced in code)

1. **Freelancers keep more.** 3.5–6% fee, capped at ₹1,500 per job. Applying is free.
2. **Paid on a schedule.** The client funds escrow before work starts, and payouts go out every Tuesday and Friday.
3. **No bidding wars.** The client sets the price, and freelancers opt in with three answers about the actual brief.
4. **Fair when it goes wrong.** One free revision, blind ratings, and a person decides every dispute.

## Decisions made on 2026-12-07

- **Payments: Razorpay only** (collection, refunds and KYC; RazorpayX for payouts). Cashfree was removed. A single provider means one reconciliation and one compliance relationship.
- **No maximum job value.** A client's first job above ₹2,000 still goes to manual review, which is the guard against chargeback fraud.
- **Blind ratings shipped**: Bayesian prior 4.5 worth 5 ratings, ratings from the last 90 days count double, scored per category, and a grace window keeps sub-3 ratings off a new worker's public record for their first 3 jobs. Each side has 14 days to rate, and one-sided ratings are revealed when the window closes.
- **Legal pages published** (Terms, Privacy, Refunds, Prohibited Work) with a "being finalised" banner until a lawyer signs off (`LEGAL_REVIEW_PENDING`).

## Roadmap, in order

### Before the first real rupee (launch blockers)
1. **Payout disbursement via RazorpayX.** Turn a `payouts` row into a transfer, write `payout_paid` / `payout_failed` to the ledger, return failures to the next cycle, and send the `payout_sent` email (the template already exists).
2. **Close the captured-but-unsettled case.** `fail_job_payment()` should write a `refunds` row so the refund drain returns the money.
3. **Project chat with contact masking.** The schema is ready: `conversations`, `messages`, `message_raw`, `message_redactions`.
4. **Sentry**, plus a cron heartbeat on the admin home screen.
5. **Entity registration, a CA (escrow/nodal structure, GST, TCS §52, TDS 194-O), and lawyer review of the legal pages.** Then flip `LEGAL_REVIEW_PENDING`.

### First month after launch
6. **Public freelancer profile pages:** samples, per-category rating with job count, member since.
7. **A refunds queue in the console** for `failed` refunds.
8. **Reports module** (abuse, plagiarism, off-platform contact). The home screen already counts them.
9. **Admin job and transaction list** (spec §16).

### When usage proves the need
10. Milestones for larger projects, worker-side cancellation and abandonment penalties, rehire, the notification centre, the AI dispute summary, and subscriptions.

## How to judge whether it works

The number that matters is **second jobs**: clients who post again and workers who deliver again. If 10 of the first 30 clients return, Zevi works.
