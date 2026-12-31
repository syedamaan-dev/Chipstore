import { NextRequest } from "next/server";
import { z } from "zod";
import { ok, route } from "@/server/http";
import { addToCart, getCart } from "@/server/services/cart";

const addSchema = z.object({
  variant_id: z.string().min(1),
  quantity: z.number().int().min(1).max(10).default(1),
});

export const GET = route(async () => {
  return ok(await getCart());
});

export const POST = route(async (req: NextRequest) => {
  const body = addSchema.parse(await req.json());
  return ok(await addToCart(body.variant_id, body.quantity));
});
