import "server-only";
import { integrations } from "../config";
import { db } from "../db";
import type { Order, Payment, PaymentProviderId } from "../db/types";
import { createStripeCheckout, refundStripe } from "./stripe";
import { applyRefund } from "./state";

export interface PaymentMethodInfo {
  id: PaymentProviderId;
  label: string;
  description: string;
  enabled: boolean;
  reason: string | null;
}

export async function availablePaymentMethods(): Promise<PaymentMethodInfo[]> {
  return [
    {
      id: "stripe",
      label: "Credit or debit card",
      description: "Secure CAD card payment processed by Stripe Checkout.",
      enabled: integrations.stripe,
      reason: integrations.stripe ? null : "Stripe is not configured yet (set STRIPE_SECRET_KEY).",
    },
  ];
}

export type StartPaymentResult = { kind: "redirect"; url: string } | { kind: "confirmation"; url: string };

/** Creates (or reuses) the Stripe payment attempt for an order and returns where to send the buyer. */
export async function startPayment(order: Order): Promise<StartPaymentResult> {
  const confirmation = `/checkout/confirmation/${order.id}?token=${order.access_token}`;
  if (order.payment_status === "paid" || order.status === "cancelled") {
    return { kind: "confirmation", url: confirmation };
  }
  let payment: Payment | null =
    (await db().select("payments", {
      where: { order_id: order.id, provider: "stripe" },
      order: [{ column: "created_at", asc: false }],
      limit: 1,
    }))[0] ?? null;

  if (payment && ["failed", "cancelled"].includes(payment.status)) {
    payment = null;
  }

  payment ??= await db().insert("payments", {
    order_id: order.id,
    provider: "stripe",
    provider_ref: null,
    provider_capture_ref: null,
    status: "pending",
    amount_cents: order.total_cents,
    currency: "CAD",
    failure_reason: null,
  });

  return { kind: "redirect", url: await createStripeCheckout(order, payment) };
}

/** Issues a refund through Stripe. */
export async function issueRefund(order: Order, amountCents: number, reason: string | null, actorId: string) {
  const payment = await db().first("payments", { order_id: order.id, provider: "stripe", status: "paid" });
  const target =
    payment ??
    (await db().select("payments", {
      where: { order_id: order.id, provider: "stripe" },
      order: [{ column: "created_at", asc: false }],
      limit: 1,
    }))[0];
  if (!target) throw new Error("No Stripe payment found for this order.");
  if (!["paid", "partially_refunded"].includes(target.status)) {
    throw new Error("Only paid or partially refunded orders can be refunded.");
  }

  const prev = await db().select("refunds", { where: { order_id: order.id, status: "succeeded" } });
  const alreadyRefunded = prev.reduce((sum, r) => sum + r.amount_cents, 0);
  if (amountCents <= 0 || alreadyRefunded + amountCents > order.total_cents) {
    throw new Error("Refund amount exceeds remaining refundable balance.");
  }

  const result = await refundStripe(target, amountCents);
  const refund = await db().insert("refunds", {
    payment_id: target.id,
    order_id: order.id,
    amount_cents: amountCents,
    reason,
    status: result.status,
    provider_ref: result.provider_ref,
    created_by: actorId,
  });

  if (result.status === "succeeded") {
    await applyRefund(target, alreadyRefunded + amountCents);
  }
  return refund;
}
