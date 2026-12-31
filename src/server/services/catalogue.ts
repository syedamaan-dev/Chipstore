import "server-only";
import { db } from "../db";
import type { Category, Inventory, Product, ProductImage, ProductVariant } from "../db/types";

export interface VariantView extends ProductVariant {
  available: number;
  in_stock: boolean;
}

export interface ProductView extends Product {
  category: Pick<Category, "id" | "slug" | "name"> | null;
  images: ProductImage[];
  variants: VariantView[];
  min_price_cents: number;
  max_price_cents: number;
  in_stock: boolean;
  low_stock: boolean;
  option_names: string[];
}

export type SortKey = "featured" | "price-asc" | "price-desc" | "newest" | "name";

export interface ProductQuery {
  category?: string;
  q?: string;
  brands?: string[];
  minPrice?: number; // cents
  maxPrice?: number; // cents
  availability?: "in-stock";
  sort?: SortKey;
  page?: number;
  pageSize?: number;
  includeDrafts?: boolean;
}

export async function getCategories(opts: { includeInactive?: boolean } = {}) {
  return db().select("categories", { where: opts.includeInactive ? {} : { is_active: true }, order: [{ column: "sort_order" }] });
}

export async function getCategoryBySlug(slug: string) {
  return db().first("categories", { slug, is_active: true });
}

function assemble(products: Product[], cats: Category[], variants: ProductVariant[], images: ProductImage[], inventory: Inventory[]): ProductView[] {
  const inv = new Map(inventory.map((i) => [i.variant_id, i]));
  return products.map((p) => {
    const vs: VariantView[] = variants
      .filter((v) => v.product_id === p.id && v.is_active)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((v) => {
        const available = Math.max(0, inv.get(v.id)?.quantity ?? 0);
        return { ...v, available, in_stock: available > 0 };
      });
    const prices = vs.map((v) => v.price_cents);
    const c = cats.find((x) => x.id === p.category_id);
    const threshold = (id: string) => inv.get(id)?.low_stock_threshold ?? 3;
    const optionNames = Array.from(new Set(vs.flatMap((v) => Object.keys(v.options ?? {}))));
    return {
      ...p,
      category: c ? { id: c.id, slug: c.slug, name: c.name } : null,
      images: images.filter((i) => i.product_id === p.id).sort((a, b) => a.sort_order - b.sort_order),
      variants: vs,
      min_price_cents: prices.length ? Math.min(...prices) : 0,
      max_price_cents: prices.length ? Math.max(...prices) : 0,
      in_stock: vs.some((v) => v.in_stock),
      low_stock: vs.some((v) => v.in_stock) && vs.filter((v) => v.in_stock).every((v) => v.available <= threshold(v.id)),
      option_names: optionNames,
    };
  });
}

async function loadViews(where: Record<string, unknown>) {
  const store = db();
  const products = await store.select("products", { where: where as never });
  if (!products.length) return [];
  const ids = products.map((p) => p.id);
  const [cats, variants, images] = await Promise.all([
    store.select("categories"),
    store.select("product_variants", { where: { product_id: { in: ids } } }),
    store.select("product_images", { where: { product_id: { in: ids } } }),
  ]);
  const inventory = variants.length ? await store.select("inventory", { where: { variant_id: { in: variants.map((v) => v.id) } } }) : [];
  return assemble(products, cats, variants, images, inventory);
}

export async function listProducts(query: ProductQuery = {}) {
  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.min(48, Math.max(1, query.pageSize ?? 12));
  let items = await loadViews(query.includeDrafts ? { deleted_at: null } : { status: "active", deleted_at: null });
  items = items.filter((p) => p.variants.length > 0);

  // Facets are computed from the catalogue *before* facet filters apply, so
  // filter options reflect what actually exists (no hard-coded options).
  let scoped = items;
  if (query.category) scoped = scoped.filter((p) => p.category?.slug === query.category);
  if (query.q) {
    const terms = query.q.toLowerCase().split(/\s+/).filter(Boolean);
    scoped = scoped.filter((p) => {
      const hay = [p.name, p.brand, p.short_description, p.description, p.category?.name, ...p.variants.map((v) => `${v.name} ${v.sku}`)]
        .join(" ")
        .toLowerCase();
      return terms.every((t) => hay.includes(t));
    });
  }
  const facets = {
    brands: Array.from(new Set(scoped.map((p) => p.brand).filter(Boolean) as string[])).sort(),
    priceMin: scoped.length ? Math.min(...scoped.map((p) => p.min_price_cents)) : 0,
    priceMax: scoped.length ? Math.max(...scoped.map((p) => p.max_price_cents)) : 0,
    inStockCount: scoped.filter((p) => p.in_stock).length,
  };

  let filtered = scoped;
  if (query.brands?.length) filtered = filtered.filter((p) => p.brand && query.brands!.includes(p.brand));
  if (query.minPrice !== undefined) filtered = filtered.filter((p) => p.max_price_cents >= query.minPrice!);
  if (query.maxPrice !== undefined) filtered = filtered.filter((p) => p.min_price_cents <= query.maxPrice!);
  if (query.availability === "in-stock") filtered = filtered.filter((p) => p.in_stock);

  const sorters: Record<SortKey, (a: ProductView, b: ProductView) => number> = {
    featured: (a, b) => Number(b.is_featured) - Number(a.is_featured) || Number(b.in_stock) - Number(a.in_stock) || a.name.localeCompare(b.name),
    "price-asc": (a, b) => a.min_price_cents - b.min_price_cents,
    "price-desc": (a, b) => b.min_price_cents - a.min_price_cents,
    newest: (a, b) => b.created_at.localeCompare(a.created_at),
    name: (a, b) => a.name.localeCompare(b.name),
  };
  filtered = [...filtered].sort(sorters[query.sort ?? "featured"]);

  const total = filtered.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  return {
    items: filtered.slice((page - 1) * pageSize, page * pageSize),
    total,
    page: Math.min(page, pageCount),
    pageCount,
    pageSize,
    facets,
  };
}

export async function getProductBySlug(slug: string, opts: { includeDrafts?: boolean } = {}) {
  const [p] = await loadViews(opts.includeDrafts ? { slug } : { slug, status: "active", deleted_at: null });
  return p ?? null;
}

export async function getProductById(id: string) {
  const [p] = await loadViews({ id });
  return p ?? null;
}

export async function getFeaturedProducts(limit = 8) {
  const { items } = await listProducts({ sort: "featured", pageSize: 48 });
  return items.filter((p) => p.is_featured).slice(0, limit);
}

export async function getRelatedProducts(product: ProductView, limit = 4) {
  const { items } = await listProducts({ pageSize: 48 });
  const same = items.filter((p) => p.id !== product.id && p.category?.id === product.category?.id);
  const others = items.filter((p) => p.id !== product.id && p.category?.id !== product.category?.id);
  return [...same, ...others].slice(0, limit);
}

export async function getApprovedReviews(productId: string) {
  return db().select("reviews", { where: { product_id: productId, status: "approved" }, order: [{ column: "created_at", asc: false }] });
}
