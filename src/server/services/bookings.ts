import "server-only";
import { randomBytes } from "node:crypto";
import type { z } from "zod";
import type { bookingSchema } from "@/lib/validation";
import { db } from "../db";
import type { BookingStatus, ServiceBooking } from "../db/types";
import { AppError } from "../http";
import { getCurrentUser } from "../auth/session";
import { sendEmail } from "../email";

export async function getPhoneCareCatalogue() {
  const store = db();
  const [categories, services, brands, models, slots, bookings] = await Promise.all([
    store.select("service_categories", { where: { is_active: true }, order: [{ column: "sort_order" }] }),
    store.select("services", { where: { is_active: true }, order: [{ column: "sort_order" }] }),
    store.select("device_brands", { where: { is_active: true }, order: [{ column: "sort_order" }] }),
    store.select("device_models", { where: { is_active: true }, order: [{ column: "sort_order" }] }),
    store.select("availability_slots", { where: { is_active: true }, order: [{ column: "starts_at" }] }),
    store.select("service_bookings"),
  ]);

  const now = Date.now();
  const activeBookings = bookings.filter((b) => b.status !== "cancelled" && b.slot_id);
  const slotViews = slots
    .filter((s) => new Date(s.starts_at).getTime() > now)
    .map((s) => {
      const booked = activeBookings.filter((b) => b.slot_id === s.id).length;
      return {
        ...s,
        booked,
        remaining: Math.max(0, s.capacity - booked),
        available: booked < s.capacity,
      };
    });

  return { categories, services, brands, models, slots: slotViews };
}

export async function getServiceBySlug(slug: string) {
  return db().first("services", { slug, is_active: true });
}

async function nextBookingReference() {
  for (let i = 0; i < 5; i++) {
    const ref = `PC-${new Date().getFullYear().toString().slice(2)}${randomBytes(4).toString("hex").toUpperCase().slice(0, 6)}`;
    if (!(await db().first("service_bookings", { reference: ref }))) return ref;
  }
  throw new Error("Could not allocate booking reference");
}

export async function createBooking(input: z.output<typeof bookingSchema>): Promise<ServiceBooking> {
  const service = await db().first("services", { id: input.service_id, is_active: true });
  if (!service) throw new AppError("invalid_service", "Selected service is not available.", 422);

  if (input.brand_id) {
    const brand = await db().first("device_brands", { id: input.brand_id, is_active: true });
    if (!brand) throw new AppError("invalid_brand", "Selected device brand is not available.", 422);
  }
  if (input.model_id) {
    const model = await db().first("device_models", { id: input.model_id, is_active: true });
    if (!model) throw new AppError("invalid_model", "Selected device model is not available.", 422);
  }

  const user = await getCurrentUser();

  return db().exclusive("availability_slots", async () => {
    if (input.mode === "appointment" && input.slot_id) {
      const slot = await db().first("availability_slots", { id: input.slot_id, is_active: true });
      if (!slot) throw new AppError("invalid_slot", "Selected appointment time is unavailable.", 422);
      if (new Date(slot.starts_at).getTime() <= Date.now()) {
        throw new AppError("slot_expired", "That appointment time has already passed.", 409);
      }
      const existing = await db().select("service_bookings", { where: { slot_id: slot.id } });
      const activeCount = existing.filter((b) => b.status !== "cancelled").length;
      if (activeCount >= slot.capacity) {
        throw new AppError("slot_full", "That appointment slot is fully booked. Please select another time.", 409);
      }
    }

    const booking = await db().insert("service_bookings", {
      reference: await nextBookingReference(),
      user_id: user?.id ?? null,
      service_id: service.id,
      brand_id: input.brand_id ?? null,
      model_id: input.model_id ?? null,
      device_other: input.device_other ?? null,
      issue_description: input.issue_description,
      mode: input.mode,
      slot_id: input.mode === "appointment" ? input.slot_id ?? null : null,
      customer_name: input.customer_name,
      email: input.email,
      phone: input.phone ?? null,
      preferred_contact: input.preferred_contact,
      status: "requested",
      admin_notes: null,
      access_token: randomBytes(24).toString("base64url"),
    });

    await db().insert("booking_status_history", {
      booking_id: booking.id,
      status: "requested",
      note: input.mode === "appointment" ? "Appointment requested" : "Service enquiry submitted",
      changed_by: user?.id ?? null,
    });

    await sendEmail("booking_received", booking.email, {
      reference: booking.reference,
      service: service.name,
      status: "Requested",
    });

    return booking;
  });
}

export async function getBookingForViewer(bookingId: string, token: string | null) {
  const booking = await db().first("service_bookings", { id: bookingId });
  if (!booking) return null;
  const user = await getCurrentUser();
  const allowed =
    (token && token.length > 10 && token === booking.access_token) ||
    (user && booking.user_id === user.id) ||
    (user && ["admin", "staff", "technician"].includes(user.role));
  if (!allowed) return null;

  const [service, brand, model, slot, history] = await Promise.all([
    db().first("services", { id: booking.service_id }),
    booking.brand_id ? db().first("device_brands", { id: booking.brand_id }) : null,
    booking.model_id ? db().first("device_models", { id: booking.model_id }) : null,
    booking.slot_id ? db().first("availability_slots", { id: booking.slot_id }) : null,
    db().select("booking_status_history", { where: { booking_id: booking.id }, order: [{ column: "created_at", asc: false }] }),
  ]);

  return { booking, service, brand, model, slot, history };
}

export async function updateBookingStatus(bookingId: string, status: BookingStatus, note: string | null, actorId: string) {
  const booking = await db().first("service_bookings", { id: bookingId });
  if (!booking) throw new AppError("not_found", "Booking not found.", 404);
  const [updated] = await db().update("service_bookings", { id: bookingId }, { status });
  await db().insert("booking_status_history", {
    booking_id: bookingId,
    status,
    note,
    changed_by: actorId,
  });
  await sendEmail("booking_update", booking.email, {
    reference: booking.reference,
    status,
    note: note ?? "",
  });
  return updated;
}
