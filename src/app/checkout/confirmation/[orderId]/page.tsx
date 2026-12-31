import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/server/db";
import { getOrderForViewer } from "@/server/services/checkout";
import { formatCAD } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function OrderConfirmationPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<{ token?: string; cancelled?: string }>;
}) {
  const { orderId } = await params;
  const sp = await searchParams;
  const order = await getOrderForViewer(orderId, sp.token ?? null);
  if (!order) notFound();

  const [items, shipments] = await Promise.all([
    db().select("order_items", { where: { order_id: order.id } }),
    db().select("shipments", { where: { order_id: order.id } }),
  ]);

  const isPaid = order.payment_status === "paid";

  return (
    <div className="container-cs max-w-3xl py-12">
      <div className="rounded-[var(--radius-lg)] border border-steel bg-white p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Badge tone={isPaid ? "care" : sp.cancelled ? "danger" : "warning"}>
            {isPaid ? "Payment Confirmed" : sp.cancelled ? "Payment Cancelled" : `Status: ${order.payment_status}`}
          </Badge>
          <span className="font-mono text-sm font-semibold text-navy">{order.order_number}</span>
        </div>

        <h1 className="mt-4 font-display text-3xl font-bold text-navy">
          {isPaid ? "Thank you for your order!" : sp.cancelled ? "Checkout was cancelled" : "Order received"}
        </h1>
        <p className="mt-2 text-sm text-slate">
          {isPaid
            ? `A confirmation email has been queued for ${order.email}.`
            : "Your order is not marked paid until Stripe confirms payment via webhook or server verification."}
        </p>

        <div className="mt-6 divide-y divide-steel rounded-[var(--radius-md)] border border-steel bg-cloud">
          {items.map((it) => (
            <div key={it.id} className="flex items-center justify-between px-4 py-3 text-sm">
              <div>
                <p className="font-semibold text-navy">{it.product_name}</p>
                <p className="text-xs text-slate">{it.variant_name} × {it.quantity}</p>
              </div>
              <span className="font-medium text-navy">{formatCAD(it.line_total_cents)}</span>
            </div>
          ))}
          <div className="flex justify-between px-4 py-3 text-sm font-bold text-navy">
            <span>Total (CAD)</span>
            <span>{formatCAD(order.total_cents)}</span>
          </div>
        </div>

        {shipments.length > 0 && (
          <div className="mt-6 rounded-[var(--radius-md)] border border-steel p-4 text-sm">
            <p className="font-semibold text-navy">Shipment Tracking</p>
            {shipments.map((s) => (
              <p key={s.id} className="mt-1 text-slate">
                {s.carrier ?? "Carrier"} — {s.tracking_number ?? "Pending"} ({s.status})
              </p>
            ))}
          </div>
        )}

        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/shop"><Button variant="primary">Continue Shopping</Button></Link>
          <Link href="/account"><Button variant="outline">View Account</Button></Link>
        </div>
      </div>
    </div>
  );
}
