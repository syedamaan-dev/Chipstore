import Link from "next/link";
import { notFound } from "next/navigation";
import { getBookingForViewer } from "@/server/services/bookings";
import { formatDateTime } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function BookingConfirmationPage({
  params,
  searchParams,
}: {
  params: Promise<{ bookingId: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { bookingId } = await params;
  const sp = await searchParams;
  const data = await getBookingForViewer(bookingId, sp.token ?? null);
  if (!data) notFound();

  const { booking, service, brand, model, slot } = data;

  return (
    <div className="container-cs max-w-2xl py-12">
      <div className="rounded-[var(--radius-lg)] border border-steel bg-white p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge tone="care">Request Received</Badge>
          <span className="font-mono text-sm font-semibold text-navy">{booking.reference}</span>
        </div>
        <h1 className="mt-4 font-display text-3xl font-bold text-navy">We&apos;ve got your Phone Care request</h1>
        <p className="mt-2 text-sm text-slate">
          A confirmation has been queued for <strong>{booking.email}</strong>. Current status: <strong>{booking.status}</strong>.
        </p>

        <dl className="mt-6 divide-y divide-steel rounded-[var(--radius-md)] border border-steel bg-cloud text-sm">
          <div className="flex justify-between px-4 py-3">
            <dt className="text-slate">Service</dt>
            <dd className="font-semibold text-navy">{service?.name ?? "Service"}</dd>
          </div>
          <div className="flex justify-between px-4 py-3">
            <dt className="text-slate">Device</dt>
            <dd className="font-semibold text-navy">{[brand?.name, model?.name, booking.device_other].filter(Boolean).join(" ") || "Not specified"}</dd>
          </div>
          <div className="flex justify-between px-4 py-3">
            <dt className="text-slate">Type</dt>
            <dd className="font-semibold capitalize text-navy">{booking.mode}</dd>
          </div>
          {slot && (
            <div className="flex justify-between px-4 py-3">
              <dt className="text-slate">Appointment</dt>
              <dd className="font-semibold text-navy">{formatDateTime(slot.starts_at)}</dd>
            </div>
          )}
        </dl>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/account"><Button variant="primary">View in Account</Button></Link>
          <Link href="/phone-care"><Button variant="outline">Back to Phone Care</Button></Link>
        </div>
      </div>
    </div>
  );
}
