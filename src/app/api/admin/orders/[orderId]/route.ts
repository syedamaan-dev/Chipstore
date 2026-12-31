import { NextRequest } from "next/server";
import { z } from "zod";
import { requirePermission } from "@/server/auth/guards";
import { db } from "@/server/db";
import { audit } from "@/server/audit";
import { AppError, ok, route } from "@/server/http";
import { issueRefund } from "@/server/payments";

const patchSchema = z.object({
  status: z.enum(["pending_payment", "paid", "processing", "fulfilled", "cancelled", "refunded", "partially_refunded"]).optional(),
  fulfillment_status: z.enum(["unfulfilled", "label_created", "shipped", "delivered", "returned", "ready_for_pickup", "picked_up"]).optional(),
  tracking_number: z.string().trim().max(100).optional(),
  carrier: z.string().trim().max(80).optional(),
  refund_cents: z.number().int().positive().optional(),
  refund_reason: z.string().trim().max(240).optional(),
});

export const PATCH = route(async (req: NextRequest, ctx: { params: Promise<{ orderId: string }> }) => {
  const actor = await requirePermission("orders:write");
  const { orderId } = await ctx.params;
  const body = patchSchema.parse(await req.json());
  const order = await db().first("orders", { id: orderId });
  if (!order) throw new AppError("not_found", "Order not found.", 404);

  if (body.refund_cents) {
    await requirePermission("payments:refund");
    const refund = await issueRefund(order, body.refund_cents, body.refund_reason ?? null, actor.id);
    await audit(actor, "order.refund", "order", order.id, { amount_cents: body.refund_cents, refund_id: refund.id });
    return ok({ refund });
  }

  const patch: Record<string, unknown> = {};
  if (body.status) patch.status = body.status;
  if (body.fulfillment_status) patch.fulfillment_status = body.fulfillment_status;
  const [updated] = Object.keys(patch).length ? await db().update("orders", { id: order.id }, patch) : [order];

  if (body.tracking_number) {
    const shipment = await db().first("shipments", { order_id: order.id });
    if (shipment) {
      await db().update("shipments", { id: shipment.id }, {
        tracking_number: body.tracking_number,
        carrier: body.carrier ?? shipment.carrier,
        status: "label_created",
      });
    } else {
      await db().insert("shipments", {
        order_id: order.id,
        provider: "shippo",
        carrier: body.carrier ?? null,
        service: order.shipping_method?.name ?? null,
        tracking_number: body.tracking_number,
        tracking_url: null,
        label_url: null,
        provider_ref: null,
        status: "label_created",
      });
    }
  }

  await audit(actor, "order.update", "order", order.id, body);
  return ok({ order: updated });
});
