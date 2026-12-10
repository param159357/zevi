# Changes to make — owner's list (10 December 2026)

Status key: ⬜ not started · 🔄 in progress · ✅ done · 💬 discuss first

---

## 1. Replace "worker" with "freelancer" ✅

Everywhere a person can read it: every screen, button, heading, error message,
email template, page title, and the legal pages.

- **Scope:** user-facing text only.
- **Not changing (unless decided otherwise):** internal code and database names
  (`worker_profiles`, `worker_earnings`, `requireRole("worker")` and so on).
  Renaming those touches 40+ migrations and the money paths, carries real risk,
  and no user ever sees them.
- **Decided:** web addresses moved too: `/worker/…` is now `/freelancer/…`, and
  `/signup/worker` is now `/signup/freelancer`. Old links redirect permanently
  (`next.config.ts`), so emails already sent still work.

## 2. Remove the word "Small" ✅

"Small" makes it sound like only small work can be done on Zevi. Remove it from:

- the homepage (headline "Small projects, handled properly.", the kicker "For
  small digital work in India", "Fees that make sense for small jobs", FAQ, and
  footer);
- page titles and descriptions (what Google and link previews show);
- the sign-in and sign-up side panel ("A marketplace for small digital projects");
- legal pages, README, `docs/product.md` and SPEC.md positioning.

New positioning to write: digital work of **any size**, with low fees and
escrow. The low entry price (from ₹149) stays as a fact, not as the identity.

> Side note: your YC one-liner currently says "Marketplace for small digital
> jobs in India". Update it to match if you resubmit.

## 3. A complete admin panel ✅

Make the console cover everything needed to run the marketplace day to day.

**Already built:** work queue (home), disputes, freelancer approvals, users
(warn / suspend / ban), payout batch review, KYC review.

**Stage 1 built (2026-12-10):** Projects (search, filter, full detail with
money and activity), Moderation (approve or reject held jobs, needs migration
`20261210090000` applied), Transactions (ledger balances, payments, refunds,
payouts) and the Audit log. The work queue now counts held jobs and links
"jobs about to expire" to Projects.

**Stage 2 built (2026-12-10):** Refunds (failed and in-flight, with a safe
retry), Reports (open and closed, with outcomes), Categories (add, edit,
retire, with volume and average price), Analytics (spec §7's six numbers),
Settings (type-checked edits to platform settings), Team (add, change role,
remove, with the last super admin protected) and Email health (release a
suppressed address). Needs migration `20261210100000` applied.

**Missing, to build:**

| Module | What it does |
|---|---|
| Projects | Search and filter every job (status, category, client, freelancer, value); open one to see its full history, files, payments and events |
| Moderation | Approve or reject jobs held for review (a client's first job above ₹2,000, and "Other" category posts) |
| Transactions | Every payment, refund and payout in one list; ledger balances (escrow held, freelancers owed, platform revenue, GST collected) |
| Refunds | Failed and stuck refunds with a retry or a manual resolution |
| Reports | Abuse, plagiarism, off-platform contact and impersonation reports, with actions |
| Categories | Add, rename and retire categories; set sample rules; volume and average price per category |
| Analytics | Spec §7's six numbers: jobs posted vs completed, time to assignment, dispute rate, freelancer and client repeat rates, and GMV and commission |
| Settings | Platform settings (review windows, limits) with an audit trail; fee slabs and tax rates shown read-only, since they are versioned |
| Audit log | Every admin action, searchable by person, action and date |
| Team | Admin members and their roles (support, reviewer, finance), instead of adding them through the SQL editor |
| Email health | Bounced and suppressed addresses, with a release button |

Every action keeps writing to the permanent audit log with a reason, and each
module stays behind its own permission.

## 4. Payment changes 💬

The owner has a different idea for payments. **Discuss before building
anything.** Nothing about payments changes until then.

## 5. Improve each panel individually ⬜

After 1–3 are done, go through each area one at a time and polish it:

1. Client panel
2. Freelancer panel
3. Admin panel
4. Public site (homepage, sign-in and sign-up, legal pages)

---

**Order of work:** 1 → 2 → 3 → (4 after discussion) → 5.
