> **Background only (2026-12-07).** Direction and decisions now live in [product.md](product.md). References to Cashfree below are historical; Razorpay is the provider.

# Zevi marketplace rulebook — proposed baseline v0.1

Status: Step 1 complete for owner review; not approved for implementation or published to users.
Date: 2026-09-27

This document defines the proposed marketplace behaviour. It is not a claim about what the current application implements, and is not a published contract or legal/tax assessment. Approval of this document authorises the next agreed implementation step only. Each subsequent step requires separate owner approval.

## 1. Product and boundaries

Zevi connects clients and independent freelancers for digital work, from quick tasks to larger projects. Keep a simple fixed-price path; add funded milestones for projects that need phased delivery. Do not market the platform as restricted to small work.

Initially support the country's currencies, payout destinations and identity checks that the payment integration actually supports. The current application assumes India and INR; international transactions are not implicitly enabled by broader marketing.

Cashfree is the selected replacement for Razorpay. Existing code still uses Razorpay. Payment collection, marketplace settlement, refunds, beneficiary verification and freelancer payouts must each be validated against the Cashfree products actually enabled for Zevi. Do not claim escrow, guaranteed payout dates, or provider capabilities before verification.

## 2. Accounts and eligibility

- One identity and login can hold both client and freelancer roles, with explicit workspace switching.
- Email and mobile verification are required before posting, applying or transacting. Browsing may remain available before verification.
- Role switching does not bypass portfolio approval, identity verification, sanctions or project permissions.
- Freelancer onboarding explains every required step and preserves progress. Request payout identity details when needed for payout eligibility, rather than collecting unnecessary information at signup.
- Proposed minimum contracting age: 18. The published eligibility wording needs appropriate review before release.
- A name mismatch or provider failure pauses verification for correction or authorised review; it does not establish fraud or automatically justify permanent removal.
- Duplicate identity indicators require investigation. A shared device/IP alone is not proof of abuse.

## 3. Project agreement and posting

Posting remains free. The brief must define deliverables, quantities, formats, source files, client inputs, revision allowance, price and deadline. Category-specific fields make these measurable.

The client may edit an unassigned brief. Once both parties agree, retain an immutable agreement snapshot, including rule version and fee quote. Material changes require both parties' acceptance; new scope requires a separate funded change or milestone before work starts.

For initial fixed-price work, retain the existing budget limits until the replacement payment path and risk controls pass acceptance tests. Larger limits are a later explicit change, not just a frontend validation edit.

## 4. Applications and selection

- Applications are linked to a project and include relevant approach, expected turnaround and useful work samples.
- Display application status and remaining capacity. Keep the existing five-active-application limit as a configurable initial default, then evaluate actual usage.
- Replace the compulsory 20-second waiting timer with brief completeness and abuse controls; waiting alone does not demonstrate understanding.
- A client selects a freelancer; the freelancer confirms availability against the agreement before the client is asked to fund it. Proposed response window: 24 hours, with reminders and explicit expiry.
- Selection is not assignment. Assignment requires confirmed funding and an available project reservation. Concurrent selection/payment attempts cannot assign two freelancers.
- When a payment succeeds after a reservation expires, reconcile it explicitly; do not silently lose the payment or overwrite an assignment.
- Withdrawals, rejected offers, expired offers and unsuccessful applications have explicit statuses and notifications.

## 5. Money and fees

Maintain separate states for funding, work, earnings, payout and refund. A successful browser checkout is not proof of a settled payment. Verified provider responses and reconciliation establish payment status.

Before payment, show project/milestone value, platform fee, applicable taxes, total charged and the freelancer's expected net earnings. Persist the accepted quote; later price changes do not rewrite an existing agreement.

Fee percentages, minimum fees, payout charges and tax handling remain a dedicated decision gate after Cashfree capabilities and actual costs are established. Existing numbers in SPEC.md are legacy assumptions, not newly approved economics.

- Calculate amounts in integer paise on the server.
- Every money movement has an immutable ledger entry and a unique provider reference/idempotency key.
- Never release the same funds twice or refund and pay out the same funds.
- Refunds normally return through the original payment transaction, subject to provider support. Show requested, processing, successful and failed states.
- Mark a payout paid only after provider confirmation. A transfer request or assembled payout batch is not payment received.
- For uncertain timeouts, check provider status before retrying a transfer/refund.
- Legacy Razorpay transactions retain their provider identity and remain reconcilable during migration. Do not switch their refunds to Cashfree or delete provider history.

## 6. Working together

Each assignment has a private project workspace containing the accepted brief, messages, files, milestones, dates and activity history. Access belongs to the parties and authorised support staff only.

Client requests for new work, freelancer deadline extensions and budget changes are recorded proposals, not edits to the accepted agreement. Both parties must accept a change. A missing client input is flagged with a request and timestamp; the parties agree a pause/extension, or support resolves disagreement.

Use the workspace for communications and formal deliveries. Do not promise that automated masking catches every contact detail or that previews prevent copying. Establish reporting and moderation for abuse and prohibited work.

## 7. Delivery, review and revisions

A delivery identifies the agreement/milestone it satisfies, includes required files and explains what was delivered. Require a reviewable preview for work whose source format cannot be rendered safely.

Proposed review windows: 72 hours for ordinary fixed-price delivery; five calendar days for milestone deliveries. Display the deadline before funding and stamp it on delivery. Send reminders with enough time to act; track notification failures for operational attention.

One consolidated in-scope revision round is included by default and shown in the agreement. Correcting a missing agreed requirement is not automatically paid extra work. New scope needs a funded change. Additional revision rounds require mutual agreement; unresolved disagreement enters the dispute flow.

A valid revision request stops the current automatic-acceptance clock. An eligible new delivery gets a fresh review window. Define revision turnaround before starting the revision. Do not reset deadlines indefinitely through empty submissions.

Automatic acceptance requires a complete, accessible delivery, the full review window, and no open revision, dispute or relevant operational hold. Do not auto-accept during a known platform incident preventing review. A scheduled job runs the transition safely and records the reason.

## 8. Cancellation, non-response and abandonment

| Situation | Proposed resolution |
| --- | --- |
| Unfunded project | Client cancels without a platform cancellation penalty. |
| Funded, work not started | Cancel and refund unused funding; show provider refund timing. |
| Work started | Propose an evidenced settlement for agreed work completed and return unused funds; disagreement goes to support. |
| Freelancer cannot continue | Record cancellation, protect submitted work and reconcile unused funding; assess responsibility separately. |
| Client fails to provide inputs | Document requests; agree an extension/pause or ask support to resolve. |
| Deadline missed | Notify parties and offer extension, cancellation or dispute according to evidence; no automatic assumption that every delay is abandonment. |
| Delivery submitted | Accept, request an in-scope revision or dispute; do not apply arbitrary elapsed-time refund percentages. |
| Milestone project stopped | Resolve the active milestone; do not automatically reopen previously accepted milestones. |

Replace stacked automatic fines and lifetime bans with a documented, proportionate enforcement process. Distinguish a mistake, an emergency, repeated non-performance and substantiated fraud. Explain the restriction, evidence basis and review path. Never silently deduct an unexplained fine from earnings.

## 9. Disputes, release and appeals

Either party can raise an eligible project issue. The initial statement explains the problem, requested outcome and evidence; attachments carry supporting detail rather than forcing a long statement into 500 characters.

Initial proposed windows: other party response within 48 hours; support first response target two business days; decision target five business days after sufficient evidence. Targets are not guaranteed automatic outcomes. Publish progress and escalation when a target is missed.

Client ordinary dispute eligibility runs through 48 hours after acceptance. Freelancer ordinary eligibility covers assignment through the unsettled payout stage. Later fraud, chargeback or paid-out complaints go to support rather than attempting an unsupported automatic clawback.

Freeze relevant unsettled funds immediately when a valid case opens. Stop conflicting release/auto-acceptance actions. Both parties may agree a settlement; otherwise an authorised human decides release, refund or split with recorded reasons.

Allow one appeal within 48 hours of a decision, based on new evidence or a specific decision error. Preserve disputed funds until the appeal window ends and any timely appeal is resolved. Already settled external funds need a separate recovery process; never manufacture available balance.

Payout eligibility must outlast the ordinary post-acceptance dispute window and any case/appeal hold. Replace blanket new-client holds with a clearly disclosed, bounded risk policy; its exact durations and triggers are a later payment/risk decision, not silently changed here.

## 10. Reviews and reputation

Only eligible completed transactions can generate reviews. Reviews are optional and independent of release of earned funds. Proposed review window: 14 days after completion. Publish when both sides submit or the window closes; do not expose a hidden rating through notifications or APIs.

Show count and relevant project history alongside ratings. Permit a public response, reporting and evidence-based moderation. Do not delete genuine negative feedback simply because it is negative. Keep moderation reasons and audit history. Explain ranking and avoid making new freelancers permanently invisible.

## 11. Files, privacy and ownership

The agreement states deliverables, third-party asset licences, source-file inclusion and the intended rights transfer. Ownership terms need suitable review before publication; they must be visible before funding.

Proposed ordinary download availability: 30 days after final acceptance, with advance warnings. Open disputes/appeals suspend scheduled deletion. A dispute-related retention period begins after final resolution, not the first decision. Specify evidence retention separately from downloadable source files; indefinite retention is not the default.

Implement upload limits, access checks, malware handling, orphan cleanup and verified deletion. Signed links expiring is not equivalent to deleting stored files. Preserve only the evidence needed under the adopted retention policy.

## 12. Support, moderation and operations

Provide a project-linked help/report route. Staff queues include disputes, reported work, uncategorised projects, portfolio reviews, overdue assignments and stalled payments/payouts/refunds. Actions require the relevant permission and record an audit reason.

Retain clear prohibited-work rules covering illegal activity, deception, impersonation, plagiarism and academic cheating. Distinguish permitted tutoring/review/design from completing submissions dishonestly. Review reports before imposing sanctions; urgent protective holds are distinct from final punishment.

Notify users about material project, account and money events. Essential events have delivery tracking and retries; preference controls cover optional messages. Avoid claiming a message was delivered merely because it was queued.

## 13. State transitions and invariants

These are conceptual workflow states, not database enum changes in this step.

| Event | Required condition | Result |
| --- | --- | --- |
| Publish | Verified client; valid category/brief/budget | Open project; no charge |
| Select | Open project; eligible available applicant | Offer pending confirmation |
| Confirm offer | Selected freelancer; valid offer | Awaiting funding with bounded reservation |
| Confirm funding | Verified provider result; valid reservation | One assigned freelancer; accepted agreement snapshot |
| Deliver | Assigned freelancer; valid required files | Review window starts |
| Request revision | Eligible client; recorded in-scope feedback | Revision pending; previous auto-acceptance stopped |
| Accept/auto-accept | Valid review conditions; no blocking case/hold | Completed work; earnings pending eligibility |
| Open dispute | Eligible party and window | Disputed funds held; conflicting transitions blocked |
| Decide/appeal | Authorised reviewer; evidence and valid window | Audited resolution; settlement after applicable holds |
| Pay freelancer | Verified beneficiary; eligible unheld funds | Transfer pending, then provider-confirmed outcome |
| Refund | Approved unsettled amount and correct original provider | Refund pending, then provider-confirmed outcome |

Every transition rechecks actor, state and funds server-side. Use database transactions/locks and replay-safe operations. Interface visibility is not authorisation.

## 14. Acceptance scenarios

For each scenario, verify UI, permissions, stored state, notifications and ledger/provider outcomes where applicable.

1. New client and freelancer finish verification and resume interrupted signup.
2. One account adds the second role without repeating identity or bypassing approval.
3. Client publishes; freelancer applies and confirms; client funds; only one assignment exists.
4. Duplicate/delayed provider events and browser retries do not duplicate charges, assignments or earnings.
5. Clean delivery, accepted revision and valid auto-acceptance produce the correct release eligibility.
6. Missing files, open disputes and applicable holds prevent automatic release.
7. Client/freelancer cancellation and missed inputs produce explainable outcomes.
8. Dispute, settlement and appeal prevent payout of the same disputed funds.
9. Failed or uncertain payout/refund reconciles safely before retry.
10. Both parties can review without retaliation through early disclosure or withheld earnings.
11. Unrelated users cannot read messages, files, identity records or financial data.
12. Files remain available for the promised period; open cases prevent deletion.
13. Each critical journey works on mobile and with keyboard navigation.

## 15. Explicit decisions still requiring evidence

- Cashfree product access, supported funds flow, beneficiary verification and settlement constraints.
- Final fee schedule, applicable tax handling and accounting documents.
- Exact higher project limits, payout timetable, risk holds and retention obligations.
- Published marketplace terms, privacy/ownership wording and support staffing commitments.

Approval of the proposed product defaults is not a substitute for verifying these dependencies. Until each implementation passes its tests, the live application's existing behaviour remains in force.
