import { readFile } from "node:fs/promises";
import { SandboxCheckout } from "./sandbox-checkout";
export default async function SandboxCheckPage() {
  const fixture = JSON.parse(await readFile(".next/cashfree-test-session.json", "utf8"));
  return <SandboxCheckout paymentSessionId={fixture.paymentSessionId} orderId={fixture.orderId} />;
}
