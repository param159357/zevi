import { notFound } from "next/navigation";
import { PaymentReturn } from "@/components/matching/PaymentReturn";
import { requireRole } from "@/lib/auth/session";

export default async function PaymentReturnPage({ searchParams }: {
  searchParams: Promise<{ payment_id?: string }>;
}) {
  await requireRole("client");
  const { payment_id } = await searchParams;
  if (!payment_id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(payment_id)) notFound();
  return <PaymentReturn paymentId={payment_id} />;
}
