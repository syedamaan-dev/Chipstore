import "server-only";
import { randomBytes } from "node:crypto";
import { computeTax } from "@/lib/pricing";
import type { z } from "zod";
import type { checkoutSchema } from "@/lib/validation";
import { db } from "../db";
import type { Order, PaymentProviderId, ShippingAddress } from "../db/types";
import { AppError } from "../http";
import { getShippingRates, resolveShippingRate, type ShippingRate } from "../shipping";
import { buildCartView, type CartView } from "./cart";
import { getCurrentUser } from "../auth/session";
import { availablePaymentMethods } from "../payments";

export interface CheckoutQuote {
  cart: CartView;
  rates: ShippingRate[];
  selected_rate: ShippingRate | null;
  subtotal_cents: number;
  shipping_cents: number | null;
  tax: ReturnType<typeof computeTax> | null;
  total_cents: number | null;
  blockers: string[];
  notices: string[];
}

function parcelItems(cart: CartView, weights: Map<string, number | null>) {
  return cart.lines.filter((l) => l.purchasable).map((l) => ({ sku: l.variant_id, quantity: l.quantity, weight_grams: weights.get(l.variant_id) ?? null }));
}

async function variantWeights(cart: CartView) {
  if (!cart.lines.length) return new Map<string, number | null>();
  const vs = await db().select("product_variants", { where: { id: { in: cart.lines.map((l) => l.variant_id) } } });
  return new Map(vs.map((v) => [v.id, v.weight_grams]));
}

/** Server-side quote: every number shown at checkout comes from here. */
export async function quoteCheckout(cartId: string | null, address: ShippingAddress | null, rateId: string | null): Promise<CheckoutQuote> {
  const cart = await buildCartView(cartId);
  const blockers: string[] = [];
  const notices: string[] = [];
  if (!cart.lines.length) blockers.push("Your cart is empty.");
  if (cart.has_issues) blockers.push("Some items in your cart need attention before checkout.");

  let rates: ShippingRate[] = [];
  let selected: ShippingRate | null = null;
  let tax: CheckoutQuote["tax"] = null;
  if (address && cart.lines.length) {
    const items = parcelItems(cart, await variantWeights(cart));
    const r = await getShippingRates(address, items);
    rates = r.rates;
    notices.push(...r.errors);
    if (!rates.length) blockers.push("No shipping options are configured for this address yet. Please contact the store.");
    if (rateId) {
      selected = await resolveShippingRate(rateId, address, items);
      if (!selected) blockers.push("The selected shipping option is no longer available.");
    }
    const taxRates = await db().select("tax_rates", { where: { province: address.province, is_active: true } });
    tax = computeTax(cart.subtotal_cents + (selected?.amount_cents ?? 0), taxRates);
    if (!tax.configured) blockers.push(`Sales tax for ${address.province} has not been configured by the store. Orders cannot be placed for this province yet.`);
    if (tax.uses_demo_rates) notices.push("Tax uses DEMO configuration — rates must be confirmed by CHIPSTORE before launch.");
    if (selected?.is_demo) notices.push("Shipping uses a DEMO rate — not a confirmed carrier charge.");
  }
  const total = selected && tax?.configured ? cart.subtotal_cents + selected.amount_cents + tax.total_cents : null;
  return {
    cart,
    rates,
    selected_rate: selected,
    subtotal_cents: cart.subtotal_cents,
    shipping_cents: selected?.amount_cents ?? null,
    tax,
    total_cents: total,
    blockers,
    notices,
  };
}

async function nextOrderNumber() {
  // Human-friendly, non-sequential (does not leak order volume).
  for (let i = 0; i < 5; i++) {
    const n = `CS-${new Date().getFullYear().toString().slice(2)}${randomBytes(4).toString("hex").toUpperCase().slice(0, 6)}`;
    if (!(await db().first("orders", { order_number: n }))) return n;
  }
  throw new Error("Could not allocate order number");
}

/**
 * Creates an order in `pending_payment` from the trusted server-side quote
 * and reserves stock atomically. Idempotent on idempotency_key so double
 * clicks / refreshes never create duplicate orders.
 */
export async function createOrder(cartId: string, input: z.output<typeof checkoutSchema>): Promise<Order> {
  const existing = await db().first("orders", { idempotency_key: input.idempotency_key });
  if (existing) return existing;

  const methods = await availablePaymentMethods();
  if (!methods.find((m) => m.id === input.payment_provider && m.enabled)) {
    throw new AppError("payment_unavailable", "The selected payment method is not available.", 422);
  }

  const user = await getCurrentUser();
  return db().exclusive("inventory", async () => {
    const again = await db().first("orders", { idempotency_key: input.idempotency_key });
    if (again) return again;

    const quote = await quoteCheckout(cartId, input.address, input.shipping_method_id);
    if (quote.blockers.length || quote.total_cents === null || !quote.selected_rate || !quote.tax) {
      throw new AppError("checkout_blocked", quote.blockers[0] ?? "Checkout cannot be completed.", 409);
    }
    const lines = quote.cart.lines;

    // Reserve stock (Postgres additionally enforces quantity >= 0 via CHECK).
    const inventory = await db().select("inventory", { where: { variant_id: { in: lines.map((l) => l.variant_id) } } });
    for (const l of lines) {
      const inv = inventory.find((i) => i.variant_id === l.variant_id);
      if (!inv || inv.quantity < l.quantity) throw new AppError("insufficient_stock", `${l.product_name} (${l.variant_name}) no longer has enough stock.`, 409);
    }
    for (const l of lines) {
      const inv = inventory.find((i) => i.variant_id === l.variant_id)!;
      await db().update("inventory", { id: inv.id }, { quantity: inv.quantity - l.quantity });
    }

    const order = await db().insert("orders", {
      order_number: await nextOrderNumber(),
      user_id: user?.id ?? null,
      email: input.email,
      customer_name: input.customer_name,
      phone: input.phone ?? null,
      shipping_address: input.address,
      status: "pending_payment",
      payment_status: "unpaid",
      fulfillment_status: "unfulfilled",
      currency: "CAD",
      subtotal_cents: quote.subtotal_cents,
      shipping_cents: quote.selected_rate.amount_cents,
      tax_cents: quote.tax.total_cents,
      total_cents: quote.total_cents,
      tax_breakdown: quote.tax.lines,
      shipping_method: {
        provider: quote.selected_rate.provider,
        method_id: quote.selected_rate.id,
        name: quote.selected_rate.name,
        carrier: quote.selected_rate.carrier,
        amount_cents: quote.selected_rate.amount_cents,
        estimated_days: quote.selected_rate.estimated_days,
        is_demo: quote.selected_rate.is_demo,
      },
      payment_provider: input.payment_provider as PaymentProviderId,
      uses_demo_config: quote.tax.uses_demo_rates || quote.selected_rate.is_demo,
      access_token: randomBytes(24).toString("base64url"),
      idempotency_key: input.idempotency_key,
      notes: null,
    });
    await db().insertMany(
      "order_items",
      lines.map((l) => ({
        order_id: order.id, product_id: l.product_id, variant_id: l.variant_id, product_name: l.product_name, variant_name: l.variant_name,
        sku: l.variant_id, image_url: l.image_url, unit_price_cents: l.unit_price_cents, quantity: l.quantity, line_total_cents: l.line_total_cents,
      })),
    );
    // Replace SKU placeholder with the real SKU values.
    const vs = await db().select("product_variants", { where: { id: { in: lines.map((l) => l.variant_id) } } });
    for (const v of vs) await db().update("order_items", { order_id: order.id, variant_id: v.id }, { sku: v.sku });
    return order;
  });
}

/** Finds an order the current visitor may view (owner, staff, or holder of the access token). */
export async function getOrderForViewer(orderId: string, token: string | null) {
  const order = await db().first("orders", { id: orderId });
  if (!order) return null;
  const user = await getCurrentUser();
  const allowed =
    (token && token.length > 10 && token === order.access_token) ||
    (user && order.user_id === user.id) ||
    (user && ["admin", "staff"].includes(user.role));
  return allowed ? order : null;
}
