import "server-only";
import type { ShippingAddress, ShipmentStatus } from "../db/types";

export interface ShippingParcelItem {
  sku: string;
  quantity: number;
  weight_grams: number | null;
}

export interface ShippingRate {
  /** Opaque id: "<provider>:<ref>" — re-validated server-side at order creation. */
  id: string;
  provider: string;
  name: string;
  carrier: string | null;
  amount_cents: number;
  /** Only populated when returned by the provider / configured by staff. */
  estimated_days: string | null;
  kind: "ship" | "pickup";
  is_demo: boolean;
}

export interface CreatedShipment {
  provider_ref: string | null;
  carrier: string | null;
  service: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  label_url: string | null;
  status: ShipmentStatus;
}

export interface TrackingEvent {
  status: ShipmentStatus;
  description: string | null;
  location: string | null;
  occurred_at: string;
}

/**
 * Provider contract. Add a new carrier aggregator (e.g. Canada Post,
 * EasyPost, ShipStation) by implementing this interface and registering it
 * in ./index.ts — checkout code does not change.
 */
export interface ShippingProvider {
  readonly id: string;
  readonly label: string;
  isConfigured(): boolean;
  getRates(to: ShippingAddress, items: ShippingParcelItem[]): Promise<ShippingRate[]>;
  /** Returns the authoritative rate for an id previously returned by getRates. */
  resolveRate(rateRef: string, to: ShippingAddress, items: ShippingParcelItem[]): Promise<ShippingRate | null>;
  createShipment?(input: { rateRef: string; orderNumber: string }): Promise<CreatedShipment>;
  track?(carrier: string, trackingNumber: string): Promise<TrackingEvent[]>;
}
