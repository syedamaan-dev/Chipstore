import { getPhoneCareCatalogue } from "@/server/services/bookings";
import { BookingForm } from "@/components/booking/booking-form";

export const dynamic = "force-dynamic";

export default async function BookingPage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string }>;
}) {
  const sp = await searchParams;
  const catalogue = await getPhoneCareCatalogue();

  return (
    <div className="container-cs max-w-3xl py-12">
      <p className="eyebrow">Phone Care</p>
      <h1 className="mt-1 font-display text-3xl font-bold text-navy sm:text-4xl">Book a Repair or Enquiry</h1>
      <p className="mt-2 text-sm text-slate">
        Select your device, describe the issue, and choose an available slot or submit an enquiry. Double-booking is prevented server-side.
      </p>
      <div className="mt-8">
        <BookingForm catalogue={catalogue} defaultServiceId={sp.service} />
      </div>
    </div>
  );
}
