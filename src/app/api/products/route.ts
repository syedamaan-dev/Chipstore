import { NextRequest } from "next/server";
import { ok, route } from "@/server/http";
import { listProducts, type SortKey } from "@/server/services/catalogue";

export const GET = route(async (req: NextRequest) => {
  const sp = req.nextUrl.searchParams;
  const brands = sp.getAll("brand").filter(Boolean);
  const minPrice = sp.get("minPrice") ? Number(sp.get("minPrice")) : undefined;
  const maxPrice = sp.get("maxPrice") ? Number(sp.get("maxPrice")) : undefined;
  const data = await listProducts({
    category: sp.get("category") || undefined,
    q: sp.get("q") || undefined,
    brands: brands.length ? brands : undefined,
    minPrice: Number.isFinite(minPrice) ? minPrice : undefined,
    maxPrice: Number.isFinite(maxPrice) ? maxPrice : undefined,
    availability: sp.get("availability") === "in-stock" ? "in-stock" : undefined,
    sort: (sp.get("sort") as SortKey) || "featured",
    page: Number(sp.get("page") || 1),
    pageSize: Number(sp.get("pageSize") || 12),
  });
  return ok(data);
});
