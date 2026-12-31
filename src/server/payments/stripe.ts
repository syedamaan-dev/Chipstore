import "server-only";
import Stripe from "stripe";
import { config } from "../config";
import { db } from "../db";
import type { Order, Payment } from "../db/types";
import { applyRefund, cancelUnpaidOrder, markEventProcessed, markPaymentFailed, markPaymentPending, markPaymentSucceeded, recordEventOnce } from "./state";

let client: Stripe | null = null;
export function stripe() {
  if (!config.stripe.secretKey) throw new Error("Stripe is not configured");
  client ??= new Stripe(config.stripe.secretKey, { maxNetworkRetries: 2, timeout: 20000 });
  return client;
}

/** Creates a hosted Stripe Checkout Session from the stored (trusted) order. */
export async function createStripeCheckout(order: Order, payment: Payment): Promise<string> {
  const items = await db().select("order_items", { where: { order_id: order.id } });
  const base = config.siteUrl.replace(/\/$/, "");
  const ret = `${base}/checkout/return?provider=stripe&order=${order.id}&token=${order.access_token}`;
  const line_items: Stripe.Checkout.SessionCreateParams.LineItem[] = items.map((i) => ({
    quantity: i.quantity,
    price_data: { currency: "cad", unit_amount: i.unit_price_cents, product_data: { name: `${i.product_name} — ${i.variant_name}` } },
  }));
  if (order.shipping_cents > 0) {
    line_items.push({ quantity: 1, price_data: { currency: "cad", unit_amount: order.shipping_cents, product_data: { name: `Shipping: ${order.shipping_method?.name ?? ""}` } } });
  }
  for (const t of order.tax_breakdown) {
    if (t.amount_cents > 0) line_items.push({ quantity: 1, price_data: { currency: "cad", unit_amount: t.amount_cents, product_data: { name: `${t.label} (${(t.rate * 100).toFixed(3).replace(/\.?0+$/, "")}%)` } } });
  }
  const session = await stripe().checkout.sessions.create(
    {
      mode: "payment",
      customer_email: order.email,
      line_items,
      client_reference_id: order.id,
      metadata: { order_id: order.id, payment_id: payment.id, order_number: order.order_number },
      payment_intent_data: { metadata: { order_id: order.id, payment_id: payment.id } },
      success_url: `${ret}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${ret}&cancelled=1`,
      expires_at: Math.floor(Date.now() / 1000) + 60 * 60, // 1 hour
    },
    { idempotencyKey: `checkout-${payment.id}` },
  );
  await db().update("payments", { id: payment.id }, { provider_ref: session.id, status: "pending" });
  await db().update("orders", { id: order.id }, { payment_status: "pending" });
  if (!session.url) throw new Error("Stripe did not return a checkout URL");
  return session.url;
}

async function applySession(session: Stripe.Checkout.Session) {
  const payment = await db().first("payments", { provider: "stripe", provider_ref: session.id });
  if (!payment) return;
  if (session.payment_status === "paid") {
    const pi = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id ?? null;
    await markPaymentSucceeded(payment, { amount_cents: session.amount_total ?? -1, currency: session.currency ?? "", capture_ref: pi });
  } else if (session.status === "complete" && session.payment_status === "unpaid") {
    await markPaymentPending(payment); // async methods (e.g. bank debits) settle later via webhook
  } else if (session.status === "expired") {
    await markPaymentFailed(payment, "cancelled", "Checkout session expired");
    const order = await db().first("orders", { id: payment.order_id });
    if (order) await cancelUnpaidOrder(order, "Stripe checkout session expired");
  }
}

/** Server-side verification on return from Stripe (does not rely on the redirect alone). */
export async function verifyStripeSession(sessionId: string, orderId: string) {
  const session = await stripe().checkout.sessions.retrieve(sessionId);
  if (session.metadata?.order_id !== orderId) throw new Error("Session does not belong to this order");
  await applySession(session);
}

/** Authenticated webhook handler (signature verified with STRIPE_WEBHOOK_SECRET). */
export async function handleStripeWebhook(rawBody: string, signature: string | null) {
  if (!config.stripe.webhookSecret || !signature) throw Object.assign(new Error("Missing signature"), { status: 400 });
  const event = stripe().webhooks.constructEvent(rawBody, signature, config.stripe.webhookSecret);
  const obj = event.data.object as { id?: string; metadata?: Record<string, string> };
  const payment = obj.metadata?.payment_id ? await db().first("payments", { id: obj.metadata.payment_id }) : null;
  const rec = await recordEventOnce("stripe", event.id, event.type, payment?.id ?? null, { type: event.type, object_id: obj.id });
  if (!rec.fresh) return { duplicate: true };

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
    case "checkout.session.expired":
      await applySession(event.data.object as Stripe.Checkout.Session);
      break;
    case "checkout.session.async_payment_failed": {
      const s = event.data.object as Stripe.Checkout.Session;
      const p = await db().first("payments", { provider: "stripe", provider_ref: s.id });
      if (p) await markPaymentFailed(p, "failed", "Asynchronous payment failed");
      break;
    }
    case "charge.refunded": {
      const charge = event.data.object as Stripe.Charge;
      const pi = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
      const p = pi ? await db().first("payments", { provider: "stripe", provider_capture_ref: pi }) : null;
      if (p) await applyRefund(p, charge.amount_refunded);
      break;
    }
    default:
      break;
  }
  await markEventProcessed(rec.id);
  return { duplicate: false };
}

export async function refundStripe(payment: Payment, amountCents: number) {
  if (!payment.provider_capture_ref) throw new Error("Payment has no PaymentIntent reference");
  const r = await stripe().refunds.create({ payment_intent: payment.provider_capture_ref, amount: amountCents }, { idempotencyKey: `refund-${payment.id}-${amountCents}-${Date.now()}` });
  return { provider_ref: r.id, status: r.status === "succeeded" ? ("succeeded" as const) : r.status === "failed" ? ("failed" as const) : ("pending" as const) };
}
