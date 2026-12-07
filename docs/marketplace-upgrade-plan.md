# Marketplace upgrade — one approval per step

Current approval: Cashfree payment collection only. The owner clarified that
each approval covers one implemented change, not a documentation-only step.
Collection code and the database migration are implemented and tested; actual
sandbox checkout remains blocked by `payment_gateway_inactive` from Cashfree.
See [current evidence and limitations](cashfree-collection.md). Do not begin
Cashfree refunds, freelancer payouts or another feature without approval.

## Owner instructions

- Improve marketplace functionality and rules, not merely deployment readiness.
- Cashfree replaces Razorpay in the planned payment integration.
- Complete one step, present evidence, and wait for explicit approval before starting the next.
- Broad editing permission does not override this approval gate.

## Step 1 deliverables

- [Proposed rulebook](marketplace-rulebook.md): defaults, states, money invariants and acceptance scenarios.
- Current-versus-target differences below.
- No application rules, database records, financial settings or provider integrations changed in this step.

## Current behaviour versus proposed direction

| Area | Current evidence | Proposed direction |
| --- | --- | --- |
| Positioning | Old SPEC/README focus on small work; homepage now broader | Quick tasks and larger milestone projects |
| Payments | Razorpay collection/refund modules; payout batches stop before disbursement | Cashfree migration with collection, settlement, payout and refund reconciliation; preserve legacy transactions |
| Signup | Shared login; role-specific onboarding; local SMS fallback prints OTP | Reliable real verification, resume, explicit dual-role workspace switching |
| Hiring | Payment at selection; five opt-ins and 20-second timer | Availability confirmation, bounded reservation, then funding; replace waiting timer |
| Limits | Minimum ₹149; the ₹5,000 maximum was removed 2026-12-07 (owner decision) | Large first jobs go to manual review; revisit deadline caps for long projects |
| Reviews | Current auto-accept windows 36 hours / 3 days; reminder code exists | Proposed 72 hours / five days with revision/dispute/incident guards |
| Cancellation | Elapsed-time client refund tiers; worker cancellation missing | Both-sided cancellation and evidence-based settlement |
| KYC | Name mismatch can permanently block; no override under old spec | Restricted verification state, correction and controlled review |
| Messaging/reviews | Schema foundations, but no complete product chat/rating workflows | Private project messages; transaction-bound blind reviews |
| Files | Seven-day accepted-file setting; some formats lack previews | Proposed 30-day availability, reviewable companion files and case-aware cleanup |
| Discovery | Client list limited to recent 20; feed bounded to 50 without cursor | Real pagination, search and clear eligibility |
| Documentation | README and CLAUDE.md status corrected 2026-12-07 (Cashfree collection, reminders built, Cashfree refunds stranded); SPEC.md remains a historical baseline | Mark historical assumptions and maintain verified implementation status |

Sources: SPEC.md; CLAUDE.md; src/lib/constants/{jobs,matching,deliveries,payouts,disputes}.ts; src/lib/kyc/names.ts; src/lib/deliveries/reminders.ts; src/app/api/cron/auto-accept/route.ts; src/lib/payments; src/lib/refunds; src/lib/payouts.

## Approval sequence

Each row is its own gate. Finish and verify the current row, then ask for approval for the next row. Unexpected prerequisites are reported rather than silently expanding the approved scope.

| Step | Deliverable | Completion evidence |
| --- | --- | --- |
| 1 | Marketplace rulebook and gap assessment | Reviewable rules, transitions, defaults and open decisions |
| 2 | Cashfree integration design and compatibility audit | Current official API/product verification, required account capabilities, mapping of existing transactions, test plan; no real-money operation |
| 3 | Cashfree payment collection | Sandbox checkout, verified callbacks, duplicate/late-payment tests and recorded funding |
| 4 | Payouts, refunds and reconciliation | Sandbox success/failure/uncertain-state tests; ledger consistency; legacy-provider compatibility |
| 5 | Account/onboarding improvements | Both roles, verification, recovery and permission tests |
| 6 | Hiring and accepted project agreements | Offer confirmation, funding reservation, locked agreement and concurrency tests |
| 7 | Project communication | Private messages, attachments, unread state, reports and access tests |
| 8 | Delivery/revisions/deadline rules | Agreement-bound delivery, review windows, change requests and safe auto-acceptance |
| 9 | Cancellation, disputes and appeals | Both-party flows, evidence, holds, audited resolutions and no double settlement |
| 10 | Reputation and discovery | Blind reviews, moderation, search/pagination and fair new-freelancer visibility |
| 11 | Milestone projects | Separately funded/delivered/resolved milestones with partial-cancellation tests |
| 12 | Operational completion | Staff queues, help, notifications, file lifecycle and recoverable failures |
| 13 | Marketplace acceptance audit | Real role-based sandbox journeys, failure/concurrency/accessibility tests, remaining gaps documented |

Cashfree availability or verification requirements may change the implementation order. Any proposed reordering is presented at the next approval gate.

## Historical review request (superseded)

The original document-only approval sequence above is background planning.
The owner's later instruction authorized implementing collection first. Complete
its outstanding sandbox validation, present the result, then wait for approval
before the next type of change. The proposed rulebook is not automatically enacted.
