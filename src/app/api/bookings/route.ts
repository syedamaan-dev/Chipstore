import { NextRequest } from "next/server";
import { bookingSchema } from "@/lib/validation";
import { ok, route } from "@/server/http";
import { createBooking, getPhoneCareCatalogue } from "@/server/services/bookings";

export const GET = route(async () => {
  return ok(await getPhoneCareCatalogue());
});

export const POST = route(async (req: NextRequest) => {
  const body = bookingSchema.parse(await req.json());
  const booking = await createBooking(body);
  return ok({
    id: booking.id,
    reference: booking.reference,
    access_token: booking.access_token,
    status: booking.status,
  });
});
