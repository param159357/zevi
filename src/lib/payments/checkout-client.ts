"use client";

type CashfreeFactory = (options: { mode: "sandbox" }) => {
  checkout(options: { paymentSessionId: string; redirectTarget: "_modal" | "_self" }): Promise<unknown>;
};
declare global { interface Window { Cashfree?: CashfreeFactory } }
let loading: Promise<CashfreeFactory | null> | null = null;

/** Load on demand; blocked loads can be retried and cannot hang forever. */
export function loadCashfreeCheckout(): Promise<CashfreeFactory | null> {
  if (window.Cashfree) return Promise.resolve(window.Cashfree);
  if (loading) return loading;
  loading = new Promise(resolve => {
    const script = document.createElement("script");
    script.src = "https://sdk.cashfree.com/js/v3/cashfree.js";
    script.async = true;
    const done = (value: CashfreeFactory | null) => {
      clearTimeout(timer);
      script.onload = null;
      script.onerror = null;
      if (!value) { loading = null; script.remove(); }
      resolve(value);
    };
    const timer = setTimeout(() => done(null), 15_000);
    script.onload = () => done(window.Cashfree ?? null);
    script.onerror = () => done(null);
    document.head.appendChild(script);
  });
  return loading;
}
