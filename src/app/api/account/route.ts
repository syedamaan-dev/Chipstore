import { NextRequest } from "next/server";
import { z } from "zod";
import { addressSchema } from "@/lib/validation";
import { requireUser } from "@/server/auth/guards";
import { db } from "@/server/db";
import { ok, route } from "@/server/http";

const profilePatch = z.object({
  full_name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(30).nullable().optional(),
});

export const GET = route(async () => {
  const user = await requireUser();
  const [addresses, orders, bookings] = await Promise.all([
    db().select("addresses", { where: { user_id: user.id }, order: [{ column: "created_at", asc: false }] }),
    db().select("orders", { where: { user_id: user.id }, order: [{ column: "created_at", asc: false }] }),
    db().select("service_bookings", { where: { user_id: user.id }, order: [{ column: "created_at", asc: false }] }),
  ]);
  return ok({ user, addresses, orders, bookings });
});

export const PATCH = route(async (req: NextRequest) => {
  const user = await requireUser();
  const body = profilePatch.parse(await req.json());
  const [updated] = await db().update("profiles", { id: user.id }, body);
  return ok({ user: updated });
});

export const POST = route(async (req: NextRequest) => {
  const user = await requireUser();
  const body = addressSchema.parse(await req.json());
  const created = await db().insert("addresses", {
    user_id: user.id,
    label: "Saved address",
    full_name: body.full_name,
    line1: body.line1,
    line2: body.line2 ?? null,
    city: body.city,
    province: body.province,
    postal_code: body.postal_code,
    country: "CA",
    phone: body.phone ?? null,
    is_default: false,
  });
  return ok(created);
});
