import "server-only";
import { db } from "../db";
import type { Order, Payment, PaymentStatus } from "../db/types";
import { sendEmail } from "../email";

/**
 * Order/payment state machine. Every transition is idempotent so duplicate
 * webhooks, replays and browser refreshes converge on the same state.
 */

async function restock(orderId: string) {
  const items = await db().select("order_items", { where: { order_id: orderId } });
  await db().exclusive("inventory", async () => {
    for (const it of items) {
      if (!it.variant_id) continue;
      const inv = await db().first("inventory", { variant_id: it.variant_id });
      if (inv) await db().update("inventory", { id: inv.id }, { quantity: inv.quantity + it.quantity });
    }
  });
}

export async function markPaymentSucceeded(payment: Payment, details: { amount_cents: number; currency: string; capture_ref?: string | null }) {
  const order = await db().first("orders", { id: payment.order_id });
  if (!order) throw new Error("Order missing for payment");
  if (payment.status === "paid" || order.payment_status === "paid") return { order, changed: false };

  // Never trust a provider success that does not match our stored amount.
  if (details.amount_cents !== order.total_cents || details.currency.toUpperCase() !== "CAD") {
    await db().update("payments", { id: payment.id }, { status: "failed", failure_reason: `Amount mismatch: received ${details.amount_cents} ${details.currency}` });
    await db().update("orders", { id: order.id }, { notes: "Payment amount mismatch — manual review required." });
    console.error("[payments] amount mismatch", payment.id, details);
    return { order, changed: false };
  }

  // If the order had been cancelled (e.g. expired session) and the payment then
  // arrives, stock must be re-reserved; flag for staff review.
  const wasCancelled = order.status === "cancelled";
  await db().update("payments", { id: payment.id }, { status: "paid", provider_capture_ref: details.capture_ref ?? payment.provider_capture_ref, failure_reason: null });
  const [updated] = await db().update("orders", { id: order.id }, {
    payment_status: "paid",
    status: "paid",
    notes: wasCancelled ? "Payment received after cancellation — verify stock before fulfilment." : order.notes,
  });
  if (wasCancelled) {
    const items = await db().select("order_items", { where: { order_id: order.id } });
    await db().exclusive("inventory", async () => {
      for (const it of items) {
        const inv = it.variant_id ? await db().first("inventory", { variant_id: it.variant_id }) : null;
        if (inv) await db().update("inventory", { id: inv.id }, { quantity: inv.quantity - it.quantity });
      }
    });
  }
  await sendEmail("payment_status", order.email, { order_number: order.order_number, status: "Payment confirmed", total: (order.total_cents / 100).toFixed(2) + " CAD" });
  return { order: updated, changed: true };
}

export async function markPaymentFailed(payment: Payment, status: Extract<PaymentStatus, "failed" | "cancelled">, reason: string | null) {
  if (payment.status === "paid" || payment.status === "refunded") return false; // never downgrade a settled payment
  if (payment.status === status) return false;
  await db().update("payments", { id: payment.id }, { status, failure_reason: reason });
  const order = await db().first("orders", { id: payment.order_id });
  if (order && order.payment_status !== "paid") {
    await db().update("orders", { id: order.id }, { payment_status: status });
  }
  return true;
}

/** Cancels an unpaid order and releases reserved stock (customer cancel, expiry, admin). */
export async function cancelUnpaidOrder(order: Order, reason: string) {
  if (order.payment_status === "paid" || order.status === "cancelled") return false;
  await db().update("orders", { id: order.id }, { status: "cancelled", payment_status: order.payment_status === "unpaid" ? "cancelled" : order.payment_status, notes: reason });
  await restock(order.id);
  return true;
}

export async function markPaymentPending(payment: Payment) {
  if (["paid", "refunded", "failed", "cancelled"].includes(payment.status)) return;
  await db().update("payments", { id: payment.id }, { status: "processing" });
  await db().update("orders", { id: payment.order_id, payment_status: { in: ["unpaid", "pending"] } } as never, { payment_status: "processing" });
}

export async function applyRefund(payment: Payment, refundedTotalCents: number) {
  const order = await db().first("orders", { id: payment.order_id });
  if (!order) return;
  const full = refundedTotalCents >= order.total_cents;
  await db().update("payments", { id: payment.id }, { status: full ? "refunded" : "partially_refunded" });
  await db().update("orders", { id: order.id }, { payment_status: full ? "refunded" : "partially_refunded", status: full ? "refunded" : "partially_refunded" });
}

/** Records a provider event once. Returns false when it was already processed (replay/duplicate). */
export async function recordEventOnce(provider: Payment["provider"], eventId: string, eventType: string, paymentId: string | null, payload: unknown) {
  const existing = await db().first("payment_events", { provider, event_id: eventId });
  if (existing?.processed_at) return { fresh: false, id: existing.id };
  if (existing) return { fresh: true, id: existing.id };
  try {
    const ev = await db().insert("payment_events", { provider, event_id: eventId, event_type: eventType, payment_id: paymentId, payload, processed_at: null });
    return { fresh: true, id: ev.id };
  } catch {
    return { fresh: false, id: null }; // concurrent duplicate hit the unique index
  }
}

export async function markEventProcessed(id: string | null) {
  if (id) await db().update("payment_events", { id }, { processed_at: new Date().toISOString() });
}
