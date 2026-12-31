import "server-only";
import type { ShippingAddress } from "../db/types";
import { configuredProvider } from "./configured";
import { shippoProvider } from "./shippo";
import type { ShippingParcelItem, ShippingProvider, ShippingRate } from "./types";

export const shippingProviders: ShippingProvider[] = [shippoProvider, configuredProvider];

export function getProvider(id: string) {
  return shippingProviders.find((p) => p.id === id && p.isConfigured()) ?? null;
}

/** Aggregates rates from every configured provider. Provider failures are reported, never masked with invented rates. */
export async function getShippingRates(to: ShippingAddress, items: ShippingParcelItem[]) {
  const rates: ShippingRate[] = [];
  const errors: string[] = [];
  for (const p of shippingProviders.filter((x) => x.isConfigured())) {
    try {
      rates.push(...(await p.getRates(to, items)));
    } catch (e) {
      console.error(`[shipping:${p.id}]`, e);
      errors.push(`${p.label} rates are temporarily unavailable.`);
    }
  }
  return { rates, errors };
}

export async function resolveShippingRate(rateId: string, to: ShippingAddress, items: ShippingParcelItem[]) {
  const idx = rateId.indexOf(":");
  if (idx < 1) return null;
  const provider = getProvider(rateId.slice(0, idx));
  if (!provider) return null;
  try {
    return await provider.resolveRate(rateId.slice(idx + 1), to, items);
  } catch (e) {
    console.error("[shipping] resolveRate failed", e);
    return null;
  }
}

export type { ShippingRate } from "./types";
