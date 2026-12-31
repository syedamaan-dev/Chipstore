import Link from "next/link";
import Image from "next/image";
import { getCategories, getFeaturedProducts } from "@/server/services/catalogue";
import { ProductCard } from "@/components/product/product-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [categories, featured] = await Promise.all([getCategories(), getFeaturedProducts(8)]);

  return (
    <div>
      {/* Hero Section — Concept A: The Blue Signal */}
      <section className="relative overflow-hidden bg-navy text-white">
        <div className="absolute inset-0">
          <Image
            src="/images/campaign/hero-desktop.jpg"
            alt="CHIPSTORE flagship smartphones and electronics"
            fill
            priority
            className="hidden object-cover object-right opacity-75 md:block"
          />
          <Image
            src="/images/campaign/hero-mobile.jpg"
            alt="CHIPSTORE flagship smartphones"
            fill
            priority
            className="object-cover object-center opacity-45 md:hidden"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-navy via-navy/85 to-navy/25" />
        </div>

        <div className="container-cs relative z-10 flex min-h-[520px] flex-col justify-center py-20 lg:min-h-[600px]">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-[var(--radius-xs)] bg-signal/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-white">
              <span className="h-2 w-2 rounded-full bg-orange" />
              The Blue Signal — Canada
            </span>
            <h1 className="mt-5 font-display text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              Your Tech.
              <br />
              <span className="text-orange">Our Priority.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-steel-400 sm:text-lg">
              Shop curated smartphones, tablets, wearables, and everyday accessories — backed by certified Phone Care diagnostics and repairs.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/shop">
                <Button variant="orange" size="lg">Shop All Tech</Button>
              </Link>
              <Link href="/phone-care">
                <Button variant="outline" size="lg" className="border-white/30 bg-white/10 text-white hover:border-white hover:bg-white hover:text-navy">
                  Book Phone Care
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Value Props Strip */}
      <section className="border-b border-steel bg-cloud">
        <div className="container-cs grid grid-cols-2 gap-4 py-5 md:grid-cols-4">
          {[
            { title: "CAD Checkout", sub: "Secured by Stripe" },
            { title: "Canadian Shipping", sub: "Live rates via Shippo" },
            { title: "Certified Phone Care", sub: "Book online or enquire" },
            { title: "Sample Catalogue", sub: "Clearly labeled demo data" },
          ].map((item) => (
            <div key={item.title} className="flex flex-col border-l-2 border-signal pl-3">
              <span className="font-display text-sm font-semibold text-navy">{item.title}</span>
              <span className="text-xs text-slate">{item.sub}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Categories Grid */}
      <section className="container-cs py-16">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow">Explore by Category</p>
            <h2 className="mt-1 font-display text-3xl font-bold text-navy">Built for everyday signal</h2>
          </div>
          <Link href="/shop" className="text-sm font-semibold text-signal hover:underline">
            View entire catalogue →
          </Link>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.slice(0, 6).map((cat) => (
            <Link
              key={cat.id}
              href={`/shop?category=${cat.slug}`}
              className="group relative aspect-[16/10] overflow-hidden rounded-[var(--radius-lg)] border border-steel bg-navy"
            >
              {cat.image_url && (
                <Image
                  src={cat.image_url}
                  alt={cat.name}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover opacity-85 transition-transform duration-300 group-hover:scale-105"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-navy/90 via-navy/30 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-5 text-white">
                <h3 className="font-display text-xl font-bold">{cat.name}</h3>
                {cat.description && <p className="mt-1 text-xs text-steel-400 line-clamp-1">{cat.description}</p>}
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className="border-y border-steel bg-cloud py-16">
        <div className="container-cs">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="eyebrow">Featured Hardware</p>
              <h2 className="mt-1 font-display text-3xl font-bold text-navy">Popular picks in stock</h2>
            </div>
            <Badge tone="orange">Sample catalogue data</Badge>
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* Phone Care Editorial Split */}
      <section className="container-cs py-16">
        <div className="grid overflow-hidden rounded-[var(--radius-lg)] border border-steel bg-navy text-white lg:grid-cols-2">
          <div className="relative min-h-[300px]">
            <Image
              src="/images/campaign/care-editorial.jpg"
              alt="Technician repairing a smartphone"
              fill
              className="object-cover"
              sizes="(max-width: 1024px) 100vw, 50vw"
            />
          </div>
          <div className="flex flex-col justify-center p-8 sm:p-12">
            <Badge tone="care" className="w-fit bg-care text-white border-none">
              CHIPSTORE Phone Care
            </Badge>
            <h2 className="mt-4 font-display text-3xl font-bold leading-tight">
              Screen, battery, or diagnostics — handled properly.
            </h2>
            <p className="mt-4 text-sm leading-7 text-steel-400">
              Select your device brand and model, tell us what happened, and book an available appointment slot or submit a repair enquiry. Track status updates from your customer account.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/booking">
                <Button variant="care" size="lg">Book Appointment</Button>
              </Link>
              <Link href="/services">
                <Button variant="outline" size="lg" className="border-white/30 bg-transparent text-white hover:bg-white hover:text-navy">
                  View Services
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Store & Lifestyle Split */}
      <section className="border-t border-steel bg-cloud py-16">
        <div className="container-cs grid gap-6 md:grid-cols-2">
          <div className="relative aspect-[16/10] overflow-hidden rounded-[var(--radius-lg)] border border-steel">
            <Image src="/images/campaign/lifestyle-everyday.jpg" alt="Everyday mobile tech" fill className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-navy/85 via-navy/25 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 text-white">
              <h3 className="font-display text-2xl font-bold">Ready for everyday carry</h3>
              <p className="mt-1 text-sm text-steel-400">Fast chargers, braided cables, protective cases, and audio.</p>
              <Link href="/shop?category=accessories" className="mt-3 inline-block text-sm font-semibold text-orange hover:underline">
                Shop Accessories →
              </Link>
            </div>
          </div>
          <div className="relative aspect-[16/10] overflow-hidden rounded-[var(--radius-lg)] border border-steel">
            <Image src="/images/campaign/store-interior.jpg" alt="CHIPSTORE retail interior" fill className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-navy/85 via-navy/25 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 text-white">
              <h3 className="font-display text-2xl font-bold">Technology, Simplified.</h3>
              <p className="mt-1 text-sm text-steel-400">Questions about compatibility, orders, or device care? Reach our team.</p>
              <Link href="/contact" className="mt-3 inline-block text-sm font-semibold text-orange hover:underline">
                Contact Support →
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
