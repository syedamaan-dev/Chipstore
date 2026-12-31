import { NextRequest } from "next/server";
import { z } from "zod";
import { requirePermission } from "@/server/auth/guards";
import { db } from "@/server/db";
import { slugify } from "@/lib/utils";
import { audit } from "@/server/audit";
import { ok, route } from "@/server/http";

const createProductSchema = z.object({
  name: z.string().trim().min(2).max(160),
  brand: z.string().trim().max(80).optional().nullable(),
  category_id: z.string().optional().nullable(),
  short_description: z.string().trim().max(300).optional().nullable(),
  price_cents: z.number().int().min(0),
  sku: z.string().trim().min(2).max(60),
  quantity: z.number().int().min(0).default(10),
  status: z.enum(["draft", "active", "archived"]).default("draft"),
});

export const GET = route(async () => {
  await requirePermission("catalogue:write");
  const [products, categories, variants, inventory] = await Promise.all([
    db().select("products", { where: { deleted_at: null }, order: [{ column: "created_at", asc: false }] }),
    db().select("categories", { order: [{ column: "sort_order" }] }),
    db().select("product_variants"),
    db().select("inventory"),
  ]);
  return ok({ products, categories, variants, inventory });
});

export const POST = route(async (req: NextRequest) => {
  const actor = await requirePermission("catalogue:write");
  const body = createProductSchema.parse(await req.json());
  const slug = `${slugify(body.name)}-${Date.now().toString(36).slice(-4)}`;
  const product = await db().insert("products", {
    slug,
    name: body.name,
    brand: body.brand ?? null,
    category_id: body.category_id ?? null,
    short_description: body.short_description ?? null,
    description: body.short_description ?? null,
    specs: [],
    status: body.status,
    is_featured: false,
    is_demo: false,
    deleted_at: null,
  });
  const variant = await db().insert("product_variants", {
    product_id: product.id,
    sku: body.sku,
    name: "Standard",
    options: {},
    price_cents: body.price_cents,
    compare_at_cents: null,
    weight_grams: 300,
    is_active: true,
    sort_order: 0,
  });
  await db().insert("inventory", {
    variant_id: variant.id,
    quantity: body.quantity,
    low_stock_threshold: 3,
  });
  await audit(actor, "product.create", "product", product.id, { name: product.name, sku: body.sku });
  return ok({ product, variant });
});
