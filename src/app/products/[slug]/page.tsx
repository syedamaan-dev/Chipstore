import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getApprovedReviews, getProductBySlug, getRelatedProducts } from "@/server/services/catalogue";
import { AddToCartPanel } from "@/components/product/add-to-cart";
import { ProductCard } from "@/components/product/product-card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [related, reviews] = await Promise.all([
    getRelatedProducts(product, 4),
    getApprovedReviews(product.id),
  ]);

  const primary = product.images[0];

  return (
    <div className="container-cs py-10">
      {/* Breadcrumb */}
      <nav className="mb-6 flex flex-wrap items-center gap-2 text-xs text-slate" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-signal">Home</Link>
        <span>/</span>
        <Link href="/shop" className="hover:text-signal">Shop</Link>
        {product.category && (
          <>
            <span>/</span>
            <Link href={`/shop?category=${product.category.slug}`} className="hover:text-signal">
              {product.category.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="font-medium text-ink">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        {/* Images */}
        <div className="space-y-4">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-lg)] border border-steel bg-cloud">
            {primary ? (
              <Image src={primary.url} alt={primary.alt} fill priority className="object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate">No image</div>
            )}
          </div>
          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {product.images.map((img) => (
                <div key={img.id} className="relative aspect-square overflow-hidden rounded-[var(--radius-md)] border border-steel bg-cloud">
                  <Image src={img.url} alt={img.alt} fill className="object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Info & Purchase */}
        <div className="flex flex-col">
          <div className="flex flex-wrap items-center gap-2">
            {product.brand && <Badge tone="signal">{product.brand}</Badge>}
            {product.is_demo && <Badge tone="orange">Sample Data</Badge>}
          </div>
          <h1 className="mt-3 font-display text-3xl font-bold text-navy sm:text-4xl">{product.name}</h1>
          {product.short_description && (
            <p className="mt-3 text-base leading-7 text-slate">{product.short_description}</p>
          )}

          <div className="my-6 border-y border-steel py-6">
            <AddToCartPanel variants={product.variants} />
          </div>

          {product.description && (
            <div className="text-sm leading-7 text-slate">
              <h2 className="font-display text-base font-semibold text-navy">Overview</h2>
              <p className="mt-2">{product.description}</p>
            </div>
          )}

          {product.specs.length > 0 && (
            <div className="mt-8">
              <h2 className="font-display text-base font-semibold text-navy">Specifications</h2>
              <dl className="mt-3 divide-y divide-steel rounded-[var(--radius-md)] border border-steel bg-cloud">
                {product.specs.map((spec) => (
                  <div key={spec.label} className="grid grid-cols-2 gap-4 px-4 py-2.5 text-sm">
                    <dt className="font-medium text-slate">{spec.label}</dt>
                    <dd className="text-right font-medium text-ink">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      {/* Reviews */}
      {reviews.length > 0 && (
        <section className="mt-16 border-t border-steel pt-12">
          <h2 className="font-display text-2xl font-bold text-navy">Customer Reviews</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {reviews.map((r) => (
              <div key={r.id} className="rounded-[var(--radius-md)] border border-steel bg-white p-5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-navy">{r.author_name}</span>
                  <span className="text-sm font-semibold text-orange">{"★".repeat(r.rating)}</span>
                </div>
                {r.title && <p className="mt-1 text-sm font-semibold text-ink">{r.title}</p>}
                <p className="mt-2 text-sm text-slate">{r.body}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Related */}
      {related.length > 0 && (
        <section className="mt-16 border-t border-steel pt-12">
          <h2 className="font-display text-2xl font-bold text-navy">You may also like</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
