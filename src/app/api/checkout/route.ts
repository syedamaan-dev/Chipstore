import { NextRequest } from "next/server";
import { z } from "zod";
import { addressSchema, checkoutSchema } from "@/lib/validation";
import { AppError, ok, route } from "@/server/http";
import { currentCartId } from "@/server/services/cart";
import { createOrder, quoteCheckout } from "@/server/services/checkout";
import { availablePaymentMethods, startPayment } from "@/server/payments";

const quoteSchema = z.object({
  address: addressSchema.optional().nullable(),
  shipping_method_id: z.string().optional().nullable(),
});

export const GET = route(async () => {
  const cartId = await currentCartId();
  const [quote, payment_methods] = await Promise.all([
    quoteCheckout(cartId, null, null),
    availablePaymentMethods(),
  ]);
  return ok({ quote, payment_methods });
});

export const PUT = route(async (req: NextRequest) => {
  const body = quoteSchema.parse(await req.json());
  const cartId = await currentCartId();
  const quote = await quoteCheckout(cartId, body.address ?? null, body.shipping_method_id ?? null);
  return ok({ quote, payment_methods: await availablePaymentMethods() });
});

export const POST = route(async (req: NextRequest) => {
  const body = checkoutSchema.parse(await req.json());
  const cartId = await currentCartId();
  if (!cartId) throw new AppError("empty_cart", "Your cart is empty.", 400);
  const order = await createOrder(cartId, body);
  const payment = await startPayment(order);
  return ok({ order_id: order.id, order_number: order.order_number, access_token: order.access_token, payment });
});
