import "server-only";
import { config } from "../config";
import type { ShipmentStatus, ShippingAddress } from "../db/types";
import type { CreatedShipment, ShippingParcelItem, ShippingProvider, ShippingRate, TrackingEvent } from "./types";

const API = "https://api.goshippo.com";

async function shippo<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { Authorization: `ShippoToken ${config.shippo.apiToken}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
    signal: AbortSignal.timeout(15000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Shippo ${path} failed: ${res.status} ${await res.text().catch(() => "")}`);
  return res.json() as Promise<T>;
}

function parcelFor(items: ShippingParcelItem[]) {
  const grams = items.reduce((n, i) => n + (i.weight_grams ?? 250) * i.quantity, 0);
  // Default carton — replace with the client's packaging dimensions.
  return { length: "30", width: "22", height: "10", distance_unit: "cm", weight: String(Math.max(100, grams)), mass_unit: "g" };
}

function addressTo(a: ShippingAddress) {
  return { name: a.full_name, street1: a.line1, street2: a.line2 ?? "", city: a.city, state: a.province, zip: a.postal_code, country: "CA", phone: a.phone ?? "" };
}

interface ShippoRate {
  object_id: string;
  amount: string;
  currency: string;
  provider: string;
  servicelevel: { name: string; token: string };
  estimated_days: number | null;
  duration_terms?: string;
}

function mapRate(r: ShippoRate): ShippingRate | null {
  if (r.currency !== "CAD") return null; // never show converted/assumed currency
  return {
    id: `shippo:${r.object_id}`,
    provider: "shippo",
    name: `${r.provider} ${r.servicelevel.name}`,
    carrier: r.provider,
    amount_cents: Math.round(Number(r.amount) * 100),
    estimated_days: r.estimated_days ? `${r.estimated_days} business day${r.estimated_days === 1 ? "" : "s"} (carrier estimate)` : null,
    kind: "ship",
    is_demo: false,
  };
}

const STATUS_MAP: Record<string, ShipmentStatus> = {
  PRE_TRANSIT: "label_created", TRANSIT: "in_transit", DELIVERED: "delivered", RETURNED: "returned", FAILURE: "exception", UNKNOWN: "pending",
};

export function mapShippoStatus(s: string): ShipmentStatus {
  return STATUS_MAP[s] ?? "pending";
}

/**
 * Shippo adapter (rates, label purchase, tracking). Enabled only when
 * SHIPPO_API_TOKEN and SHIPPO_ORIGIN_ADDRESS_JSON are configured.
 */
export const shippoProvider: ShippingProvider = {
  id: "shippo",
  label: "Shippo",
  isConfigured: () => Boolean(config.shippo.apiToken && config.shippo.origin),
  async getRates(to, items) {
    const shipment = await shippo<{ rates: ShippoRate[] }>("/shipments/", {
      method: "POST",
      body: JSON.stringify({ address_from: JSON.parse(config.shippo.origin!), address_to: addressTo(to), parcels: [parcelFor(items)], async: false }),
    });
    return shipment.rates.map(mapRate).filter(Boolean).sort((a, b) => a!.amount_cents - b!.amount_cents) as ShippingRate[];
  },
  async resolveRate(ref) {
    const r = await shippo<ShippoRate>(`/rates/${encodeURIComponent(ref)}`);
    return mapRate(r);
  },
  async createShipment({ rateRef, orderNumber }): Promise<CreatedShipment> {
    const tx = await shippo<{ object_id: string; status: string; tracking_number: string; tracking_url_provider: string; label_url: string; messages: { text: string }[] }>(
      "/transactions/",
      { method: "POST", body: JSON.stringify({ rate: rateRef, label_file_type: "PDF", async: false, metadata: orderNumber }) },
    );
    if (tx.status !== "SUCCESS") throw new Error(`Label purchase failed: ${tx.messages?.map((m) => m.text).join("; ")}`);
    const rate = await shippo<ShippoRate>(`/rates/${encodeURIComponent(rateRef)}`);
    return {
      provider_ref: tx.object_id, carrier: rate.provider, service: rate.servicelevel.name, tracking_number: tx.tracking_number || null,
      tracking_url: tx.tracking_url_provider || null, label_url: tx.label_url || null, status: "label_created",
    };
  },
  async track(carrier, trackingNumber): Promise<TrackingEvent[]> {
    const t = await shippo<{ tracking_history: { status: string; status_details: string; status_date: string; location: { city?: string; state?: string } | null }[] }>(
      `/tracks/${encodeURIComponent(carrier.toLowerCase())}/${encodeURIComponent(trackingNumber)}`,
    );
    return (t.tracking_history ?? []).map((e) => ({
      status: mapShippoStatus(e.status), description: e.status_details || null,
      location: e.location ? [e.location.city, e.location.state].filter(Boolean).join(", ") || null : null, occurred_at: e.status_date,
    }));
  },
};
