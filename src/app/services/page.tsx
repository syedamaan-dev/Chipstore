import Link from "next/link";
import { getPhoneCareCatalogue } from "@/server/services/bookings";
import { formatCAD } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function ServicesPage() {
  const { services } = await getPhoneCareCatalogue();

  return (
    <div className="container-cs py-12">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-steel pb-6">
        <div>
          <p className="eyebrow">Phone Care</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-navy sm:text-4xl">Repair &amp; Care Services</h1>
        </div>
        <Link href="/booking"><Button variant="care">Book a Service</Button></Link>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {services.map((s) => (
          <div key={s.id} className="flex flex-col rounded-[var(--radius-lg)] border border-steel bg-white p-6">
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-navy">{s.name}</h2>
              {s.is_demo && <Badge tone="orange">Sample</Badge>}
            </div>
            <p className="mt-2 text-sm text-slate">{s.summary ?? s.description}</p>
            <div className="mt-4 text-sm font-semibold text-navy">
              {s.price_from_cents ? `From ${formatCAD(s.price_from_cents)} CAD` : s.price_note || "Quote on inspection"}
            </div>
            {s.duration_minutes && <p className="mt-1 text-xs text-slate">Est. duration: {s.duration_minutes} min</p>}
            <div className="mt-auto flex gap-2 pt-5">
              <Link href={`/services/${s.slug}`} className="flex-1"><Button variant="outline" className="w-full" size="sm">Details</Button></Link>
              <Link href={`/booking?service=${s.id}`} className="flex-1"><Button variant="care" className="w-full" size="sm">Book</Button></Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
