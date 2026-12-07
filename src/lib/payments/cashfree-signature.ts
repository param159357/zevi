import { createHmac, timingSafeEqual } from "node:crypto";

export function verifyCashfreeSignature(raw: string, timestamp: string | null, signature: string | null, secret: string): boolean {
  if (!timestamp || !/^\d{10,16}$/.test(timestamp) || !signature || !secret ||
      !/^[A-Za-z0-9+/]{43}=$/.test(signature)) return false;
  const expected = createHmac("sha256", secret).update(timestamp + raw).digest();
  const actual = Buffer.from(signature, "base64");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
