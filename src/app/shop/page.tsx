import Link from "next/link";
import { getCategories, listProducts, type SortKey } from "@/server/services/catalogue";
import { ProductCard } from "@/components/product/product-card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const category = typeof sp.category === "string" ? sp.category : undefined;
  const q = typeof sp.q === "string" ? sp.q : undefined;
  const brandParam = sp.brand;
  const brands = Array.isArray(brandParam) ? brandParam : brandParam ? [brandParam] : undefined;
  const availability = sp.availability === "in-stock" ? "in-stock" : undefined;
  const sort = (typeof sp.sort === "string" ? sp.sort : "featured") as SortKey;
  const page = Number(typeof sp.page === "string" ? sp.page : 1) || 1;

  const [categories, result] = await Promise.all([
    getCategories(),
    listProducts({ category, q, brands, availability, sort, page, pageSize: 12 }),
  ]);

  const activeCategory = categories.find((c) => c.slug === category);

  function buildUrl(overrides: Record<string, string | undefined>) {
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    if (q) params.set("q", q);
    if (availability) params.set("availability", availability);
    if (sort && sort !== "featured") params.set("sort", sort);
    if (brands?.[0]) params.set("brand", brands[0]);
    for (const [k, v] of Object.entries(overrides)) {
      if (v) params.set(k, v);
      else params.delete(k);
    }
    const qs = params.toString();
    return qs ? `/shop?${qs}` : "/shop";
  }

  return (
    <div className="container-cs py-10">
      <div className="flex flex-col gap-3 border-b border-steel pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="eyebrow">Catalogue</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-navy sm:text-4xl">
            {activeCategory ? activeCategory.name : q ? `Results for “${q}”` : "All Products"}
          </h1>
          <p className="mt-1 text-sm text-slate">
            Showing {result.items.length} of {result.total} products in CAD.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="orange">Sample catalogue</Badge>
          <form action="/shop" method="get" className="flex gap-2">
            {category && <input type="hidden" name="category" value={category} />}
            <input
              type="search"
              name="q"
              defaultValue={q ?? ""}
              placeholder="Search products..."
              className="h-10 w-48 rounded-[var(--radius-md)] border border-steel px-3 text-sm sm:w-64"
            />
            <button
              type="submit"
              className="h-10 rounded-[var(--radius-md)] bg-signal px-4 text-sm font-medium text-white hover:bg-signal-800"
            >
              Search
            </button>
          </form>
        </div>
      </div>

      {/* Category chips */}
      <div className="mt-5 flex flex-wrap gap-2">
        <Link
          href={buildUrl({ category: undefined, page: undefined })}
          className={`rounded-[var(--radius-sm)] border px-3 py-1.5 text-sm font-medium transition-colors ${
            !category ? "border-signal bg-signal text-white" : "border-steel bg-white text-ink hover:border-signal"
          }`}
        >
          All
        </Link>
        {categories.map((cat) => (
          <Link
            key={cat.id}
            href={buildUrl({ category: cat.slug, page: undefined })}
            className={`rounded-[var(--radius-sm)] border px-3 py-1.5 text-sm font-medium transition-colors ${
              category === cat.slug
                ? "border-signal bg-signal text-white"
                : "border-steel bg-white text-ink hover:border-signal"
            }`}
          >
            {cat.name}
          </Link>
        ))}
      </div>

      {/* Secondary Filters */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-steel bg-cloud px-4 py-3 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-navy">Filter:</span>
          <Link
            href={buildUrl({ availability: availability ? undefined : "in-stock", page: undefined })}
            className={`rounded px-2.5 py-1 text-xs font-medium ${
              availability ? "bg-care text-white" : "bg-white text-ink border border-steel"
            }`}
          >
            In Stock Only ({result.facets.inStockCount})
          </Link>
          {result.facets.brands.map((b) => (
            <Link
              key={b}
              href={buildUrl({ brand: brands?.includes(b) ? undefined : b, page: undefined })}
              className={`rounded px-2.5 py-1 text-xs font-medium ${
                brands?.includes(b) ? "bg-navy text-white" : "bg-white text-ink border border-steel"
              }`}
            >
              {b}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate">Sort:</span>
          {(
            [
              ["featured", "Featured"],
              ["price-asc", "Price ↑"],
              ["price-desc", "Price ↓"],
              ["name", "Name"],
            ] as [SortKey, string][]
          ).map(([key, label]) => (
            <Link
              key={key}
              href={buildUrl({ sort: key, page: undefined })}
              className={`text-xs font-medium ${sort === key ? "text-signal underline" : "text-slate hover:text-navy"}`}
            >
              {label}
            </Link>
          ))}
        </div>
      </div>

      {/* Product Grid */}
      {result.items.length === 0 ? (
        <div className="mt-12 rounded-[var(--radius-lg)] border border-steel bg-cloud p-12 text-center">
          <h2 className="font-display text-xl font-semibold text-navy">No products match those filters</h2>
          <p className="mt-2 text-sm text-slate">Try clearing your search or selecting a different category.</p>
          <Link href="/shop" className="mt-5 inline-block text-sm font-semibold text-signal hover:underline">
            Reset all filters →
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {result.items.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {result.pageCount > 1 && (
        <div className="mt-10 flex items-center justify-center gap-2">
          {Array.from({ length: result.pageCount }, (_, i) => i + 1).map((n) => (
            <Link
              key={n}
              href={buildUrl({ page: String(n) })}
              className={`flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border text-sm font-medium ${
                n === result.page ? "border-signal bg-signal text-white" : "border-steel bg-white text-ink hover:border-signal"
              }`}
            >
              {n}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
