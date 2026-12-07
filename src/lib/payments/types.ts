import type { CommissionBreakdown } from "@/lib/money/commission";

export type CheckoutHandoff = {
  paymentId: string;
  paymentSessionId: string;
  amountPaise: number;
  mode: "sandbox";
};
export type StartPaymentResult =
  | { ok: true; checkout: CheckoutHandoff }
  | { ok: true; assignedWorkerId: string }
  | { ok: false; error: string; paymentId?: string };

/**
 * `retryable` separates "your card was declined, try another" from "we have
 * your money and could not finish" — the second is not something to offer a
 * client a retry button for, because a second payment is the last thing that
 * should happen next.
 */
export type ConfirmPaymentResult =
  | { ok: true; workerId: string }
  | { ok: false; error: string; retryable: boolean };

/** What `open_job_payment` freezes into `job_financials`. Assembled in one
 *  place from a `CommissionBreakdown` so no caller builds it field by field. */
export type FrozenPrice = {
  budget_paise: number;
  client_commission_bps: number;
  worker_commission_bps: number;
  client_commission_paise: number;
  worker_commission_paise: number;
  tax_rate_bps: number;
  client_tax_paise: number;
  worker_tax_paise: number;
  client_total_paise: number;
  worker_net_paise: number;
  platform_gross_paise: number;
  floor_applied: boolean;
  cap_applied: boolean;
};

export type JobQuote = {
  breakdown: CommissionBreakdown;
  slabId: string;
  taxRateId: string;
  price: FrozenPrice;
};
