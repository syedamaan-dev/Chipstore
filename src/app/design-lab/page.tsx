import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const SWATCHES = [
  { name: "Signal Blue", hex: "#083D91", className: "bg-signal text-white" },
  { name: "Deep Navy", hex: "#071B3B", className: "bg-navy text-white" },
  { name: "Signal Orange", hex: "#F7931E", className: "bg-orange text-navy" },
  { name: "Care Green", hex: "#279E60", className: "bg-care text-white" },
  { name: "Cloud White", hex: "#F5F7FA", className: "bg-cloud text-ink border border-steel" },
  { name: "Soft Steel", hex: "#DCE3EC", className: "bg-steel text-ink" },
];

export default function DesignLabPage() {
  return (
    <div className="container-cs py-12">
      <div className="border-b border-steel pb-6">
        <Badge tone="orange">Internal Design Showcase</Badge>
        <h1 className="mt-2 font-display text-4xl font-bold text-navy">CHIPSTORE Design Lab</h1>
        <p className="mt-2 text-sm text-slate">
          THE BLUE SIGNAL — Technology, Simplified. Live component showcase, moodboard, brand tokens, and Concept A production direction.
        </p>
      </div>

      {/* 1. Tokens & Brand Moodboard */}
      <section className="mt-12">
        <h2 className="font-display text-2xl font-bold text-navy">1. Brand Palette &amp; Tokens</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {SWATCHES.map((s) => (
            <div key={s.name} className="overflow-hidden rounded-[var(--radius-md)] border border-steel">
              <div className={`flex h-24 items-end p-3 font-mono text-xs font-semibold ${s.className}`}>{s.hex}</div>
              <div className="bg-white p-3 text-xs font-semibold text-navy">{s.name}</div>
            </div>
          ))}
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="relative aspect-[16/9] overflow-hidden rounded-[var(--radius-lg)] border border-steel">
            <Image src="/images/campaign/hero-desktop.jpg" alt="Brand moodboard desktop hero" fill className="object-cover" />
          </div>
          <div className="relative aspect-[16/9] overflow-hidden rounded-[var(--radius-lg)] border border-steel">
            <Image src="/images/campaign/care-editorial.jpg" alt="Brand moodboard phone care" fill className="object-cover" />
          </div>
        </div>
      </section>

      {/* 2. Three Homepage Concepts */}
      <section className="mt-12">
        <h2 className="font-display text-2xl font-bold text-navy">2. Homepage Concepts</h2>
        <div className="mt-4 grid gap-5 md:grid-cols-3">
          {[
            { title: "Concept A — The Blue Signal", status: "Selected Production", desc: "High-contrast navy hero, orange signal CTA, structured hardware grids, and editorial Phone Care split." },
            { title: "Concept B — Service-First Retail", status: "Archive", desc: "Leads with Phone Care diagnostics and booking before hardware discovery." },
            { title: "Concept C — Editorial Flagship", status: "Archive", desc: "Large-format lifestyle photography with minimalist product rows." },
          ].map((c, i) => (
            <div key={c.title} className={`rounded-[var(--radius-lg)] border p-5 ${i === 0 ? "border-signal bg-signal-50" : "border-steel bg-white"}`}>
              <Badge tone={i === 0 ? "signal" : "neutral"}>{c.status}</Badge>
              <h3 className="mt-3 font-display text-lg font-bold text-navy">{c.title}</h3>
              <p className="mt-2 text-sm text-slate">{c.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Component Library */}
      <section className="mt-12">
        <h2 className="font-display text-2xl font-bold text-navy">3. Components &amp; Typography</h2>
        <div className="mt-4 flex flex-wrap gap-3 rounded-[var(--radius-lg)] border border-steel bg-cloud p-6">
          <Button variant="primary">Primary Signal</Button>
          <Button variant="secondary">Deep Navy</Button>
          <Button variant="orange">Signal Orange</Button>
          <Button variant="care">Care Green</Button>
          <Button variant="outline">Outline</Button>
          <Badge tone="signal">Signal</Badge>
          <Badge tone="orange">Sample</Badge>
          <Badge tone="care">In Stock</Badge>
          <Badge tone="danger">Out of Stock</Badge>
        </div>
      </section>

      {/* 4. Live Route Previews */}
      <section className="mt-12">
        <h2 className="font-display text-2xl font-bold text-navy">4. Live Production Surfaces</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["/", "Homepage (Concept A)"],
            ["/shop", "Product Listing"],
            ["/phone-care", "Phone Care Hub"],
            ["/booking", "Booking Flow"],
            ["/cart", "Full Cart"],
            ["/checkout", "Checkout (Stripe + Shippo)"],
            ["/account", "Customer Account"],
            ["/admin", "Admin Dashboard"],
          ].map(([href, label]) => (
            <Link
              key={href}
              href={href}
              className="rounded-[var(--radius-md)] border border-steel bg-white p-4 text-sm font-semibold text-navy hover:border-signal hover:text-signal"
            >
              {label} →
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
