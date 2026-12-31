import { NextRequest } from "next/server";
import { z } from "zod";
import { requirePermission } from "@/server/auth/guards";
import { audit } from "@/server/audit";
import { ok, route } from "@/server/http";
import { updateBookingStatus } from "@/server/services/bookings";

const schema = z.object({
  status: z.enum(["requested", "confirmed", "in_progress", "completed", "cancelled"]),
  note: z.string().trim().max(400).optional().nullable(),
});

export const PATCH = route(async (req: NextRequest, ctx: { params: Promise<{ bookingId: string }> }) => {
  const actor = await requirePermission("bookings:write");
  const { bookingId } = await ctx.params;
  const body = schema.parse(await req.json());
  const updated = await updateBookingStatus(bookingId, body.status, body.note ?? null, actor.id);
  await audit(actor, "booking.update_status", "service_booking", bookingId, body);
  return ok({ booking: updated });
});
