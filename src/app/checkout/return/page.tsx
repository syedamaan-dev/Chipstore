import { redirect } from "next/navigation";
import { verifyStripeSession } from "@/server/payments/stripe";
import { getOrderForViewer } from "@/server/services/checkout";
import { clearCart, currentCartId } from "@/server/services/cart";

export const dynamic = "force-dynamic";

export default async function CheckoutReturnPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const orderId = sp.order;
  const token = sp.token ?? null;
  const sessionId = sp.session_id;
  const cancelled = sp.cancelled === "1";

  if (!orderId) redirect("/cart");

  const order = await getOrderForViewer(orderId, token);
  if (!order) redirect("/cart");

  if (!cancelled && sessionId) {
    try {
      await verifyStripeSession(sessionId, order.id);
      const cartId = await currentCartId();
      if (cartId) await clearCart(cartId);
    } catch (e) {
      console.error("[checkout/return] verification failed", e);
    }
  }

  redirect(`/checkout/confirmation/${order.id}?token=${encodeURIComponent(token ?? "")}${cancelled ? "&cancelled=1" : ""}`);
}
