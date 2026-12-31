import Link from "next/link";
import Image from "next/image";
import { getPhoneCareCatalogue } from "@/server/services/bookings";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatCAD } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function PhoneCarePage() {
  const { services, brands } = await getPhoneCareCatalogue();

  return (
    <div>
      <section className="relative overflow-hidden bg-navy text-white">
        <div className="absolute inset-0">
          <Image src="/images/campaign/care-booking.jpg" alt="CHIPSTORE Phone Care" fill className="object-cover opacity-40" />
          <div className="absolute inset-0 bg-gradient-to-r from-navy via-navy/85 to-navy/30" />
        </div>
        <div className="container-cs relative z-10 py-20">
          <Badge tone="care" className="bg-care text-white border-none">CHIPSTORE Phone Care</Badge>
          <h1 className="mt-4 max-w-2xl font-display text-4xl font-bold sm:text-5xl">
            Expert diagnostics &amp; device repair, simplified.
          </h1>
          <p className="mt-4 max-w-xl text-base leading-7 text-steel-400">
            Choose your brand and model, describe the issue, and reserve an open appointment slot or send an enquiry directly to our technicians.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/booking"><Button variant="care" size="lg">Book Appointment</Button></Link>
            <Link href="/services"><Button variant="outline" size="lg" className="border-white/30 bg-transparent text-white hover:bg-white hover:text-navy">Browse Services</Button></Link>
          </div>
        </div>
      </section>

      <section className="container-cs py-16">
        <p className="eyebrow">Supported Brands</p>
        <div className="mt-4 flex flex-wrap gap-3">
          {brands.map((b) => (
            <span key={b.id} className="rounded-[var(--radius-md)] border border-steel bg-cloud px-4 py-2 text-sm font-semibold text-navy">
              {b.name}
            </span>
          ))}
        </div>

        <h2 className="mt-12 font-display text-3xl font-bold text-navy">Available Services</h2>
        <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {services.map((s) => (
            <Link
              key={s.id}
              href={`/services/${s.slug}`}
              className="flex flex-col rounded-[var(--radius-lg)] border border-steel bg-white p-6 transition-all hover:border-care hover:shadow-[var(--shadow-lift)]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-lg font-bold text-navy">{s.name}</span>
                {s.is_demo && <Badge tone="orange">Sample</Badge>}
              </div>
              {s.summary && <p className="mt-2 text-sm text-slate">{s.summary}</p>}
              <div className="mt-auto pt-4 text-sm font-semibold text-care-700">
                {s.price_from_cents ? `From ${formatCAD(s.price_from_cents)}` : s.price_note || "Quote on inspection"}
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
