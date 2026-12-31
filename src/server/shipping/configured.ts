import "server-only";
import { db } from "../db";
import type { ShippingMethod } from "../db/types";
import type { ShippingProvider, ShippingRate } from "./types";

function toRate(m: ShippingMethod): ShippingRate {
  return {
    id: `configured:${m.id}`,
    provider: "configured",
    name: m.name,
    carrier: m.carrier,
    amount_cents: m.price_cents,
    estimated_days: m.estimated_days,
    kind: m.kind === "pickup" ? "pickup" : "ship",
    is_demo: m.is_demo,
  };
}

/** Staff-configured rates (Admin → Settings → Shipping). */
export const configuredProvider: ShippingProvider = {
  id: "configured",
  label: "Store-configured rates",
  isConfigured: () => true,
  async getRates(to) {
    const methods = await db().select("shipping_methods", { where: { is_active: true }, order: [{ column: "sort_order" }] });
    return methods.filter((m) => !m.provinces?.length || m.provinces.includes(to.province)).map(toRate);
  },
  async resolveRate(ref, to) {
    const m = await db().first("shipping_methods", { id: ref, is_active: true });
    if (!m || (m.provinces?.length && !m.provinces.includes(to.province))) return null;
    return toRate(m);
  },
};
