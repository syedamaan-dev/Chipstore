import Link from "next/link";
import { notFound } from "next/navigation";
import { getServiceBySlug } from "@/server/services/bookings";
import { formatCAD } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function ServiceDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const service = await getServiceBySlug(slug);
  if (!service) notFound();

  return (
    <div className="container-cs max-w-3xl py-12">
      <Link href="/services" className="text-xs font-semibold text-signal hover:underline">← Back to Services</Link>
      <div className="mt-4 rounded-[var(--radius-lg)] border border-steel bg-white p-8">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="care">Phone Care</Badge>
          {service.is_demo && <Badge tone="orange">Sample Pricing Note</Badge>}
        </div>
        <h1 className="mt-3 font-display text-3xl font-bold text-navy">{service.name}</h1>
        {service.summary && <p className="mt-3 text-base text-slate">{service.summary}</p>}
        <div className="my-6 rounded-[var(--radius-md)] border border-steel bg-cloud p-4 text-sm">
          <span className="font-semibold text-navy">Pricing: </span>
          <span className="text-slate">
            {service.price_from_cents ? `Starting from ${formatCAD(service.price_from_cents)} CAD` : service.price_note || "Confirmed after device inspection."}
          </span>
          {service.duration_minutes && (
            <p className="mt-1 text-slate">Estimated bench time: {service.duration_minutes} minutes.</p>
          )}
        </div>
        {service.description && <p className="text-sm leading-7 text-slate">{service.description}</p>}
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href={`/booking?service=${service.id}`}><Button variant="care" size="lg">Book This Service</Button></Link>
          <Link href="/contact"><Button variant="outline" size="lg">Ask a Question</Button></Link>
        </div>
      </div>
    </div>
  );
}
