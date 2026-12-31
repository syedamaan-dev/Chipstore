import { NextRequest } from "next/server";
import { z } from "zod";
import { ok, route } from "@/server/http";
import { removeCartItem, updateCartItem } from "@/server/services/cart";

const patchSchema = z.object({
  quantity: z.number().int().min(0).max(10).optional(),
  variant_id: z.string().min(1).optional(),
});

export const PATCH = route(async (req: NextRequest, ctx: { params: Promise<{ itemId: string }> }) => {
  const { itemId } = await ctx.params;
  const body = patchSchema.parse(await req.json());
  return ok(await updateCartItem(itemId, body));
});

export const DELETE = route(async (_req: NextRequest, ctx: { params: Promise<{ itemId: string }> }) => {
  const { itemId } = await ctx.params;
  return ok(await removeCartItem(itemId));
});
