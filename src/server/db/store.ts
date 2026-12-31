import type { TableMap, TableName } from "./types";

export type WhereValue = unknown | { in: unknown[] } | { neq: unknown } | { gte: unknown } | { lte: unknown };
export type Where<T> = { [K in keyof T]?: T[K] | { in: T[K][] } | { neq: T[K] } | { gte: T[K] } | { lte: T[K] } };

export interface OrderBy<T> {
  column: keyof T & string;
  asc?: boolean;
}

export interface SelectOptions<T> {
  where?: Where<T>;
  order?: OrderBy<T>[];
  limit?: number;
  offset?: number;
}

export type Insert<T> = Omit<T, "id" | "created_at" | "updated_at"> & Partial<Pick<T, Extract<keyof T, "id" | "created_at" | "updated_at">>>;

/**
 * Minimal, driver-agnostic table gateway. All business logic in
 * src/server/services talks to this interface, never to a vendor SDK.
 */
export interface DataStore {
  readonly kind: "local" | "supabase";
  select<N extends TableName>(table: N, opts?: SelectOptions<TableMap[N]>): Promise<TableMap[N][]>;
  first<N extends TableName>(table: N, where: Where<TableMap[N]>): Promise<TableMap[N] | null>;
  count<N extends TableName>(table: N, where?: Where<TableMap[N]>): Promise<number>;
  insert<N extends TableName>(table: N, row: Insert<TableMap[N]>): Promise<TableMap[N]>;
  insertMany<N extends TableName>(table: N, rows: Insert<TableMap[N]>[]): Promise<TableMap[N][]>;
  update<N extends TableName>(table: N, where: Where<TableMap[N]>, patch: Partial<TableMap[N]>): Promise<TableMap[N][]>;
  remove<N extends TableName>(table: N, where: Where<TableMap[N]>): Promise<number>;
  /**
   * Serialises a critical section (stock decrement, slot reservation).
   * Local driver: in-process mutex. Supabase driver: DB constraints and
   * triggers in the migrations provide the actual guarantee.
   */
  exclusive<R>(key: string, fn: () => Promise<R>): Promise<R>;
}

export class DbConflictError extends Error {
  constructor(public table: string, public constraint: string) {
    super(`Unique constraint violated on ${table} (${constraint})`);
    this.name = "DbConflictError";
  }
}

/** Unique constraints — mirrored from the SQL migrations for the local driver. */
export const UNIQUE_CONSTRAINTS: Partial<Record<TableName, string[][]>> = {
  profiles: [["email"]],
  categories: [["slug"]],
  products: [["slug"]],
  product_variants: [["sku"]],
  inventory: [["variant_id"]],
  cart_items: [["cart_id", "variant_id"]],
  orders: [["order_number"], ["idempotency_key"], ["access_token"]],
  payments: [["provider", "provider_ref"]],
  payment_events: [["provider", "event_id"]],
  service_categories: [["slug"]],
  services: [["slug"]],
  device_brands: [["slug"]],
  device_models: [["brand_id", "slug"]],
  service_bookings: [["reference"], ["access_token"]],
  content_pages: [["slug"]],
  site_settings: [["key"]],
  local_credentials: [["user_id"]],
  tax_rates: [["province", "label"]],
};

export function matchesWhere(row: Record<string, unknown>, where?: Record<string, unknown>): boolean {
  if (!where) return true;
  for (const [key, cond] of Object.entries(where)) {
    const v = row[key];
    if (cond !== null && typeof cond === "object" && !Array.isArray(cond)) {
      const c = cond as Record<string, unknown>;
      if ("in" in c) {
        if (!(c.in as unknown[]).includes(v)) return false;
        continue;
      }
      if ("neq" in c) {
        if (v === c.neq) return false;
        continue;
      }
      if ("gte" in c) {
        if (v === null || v === undefined || (v as never) < (c.gte as never)) return false;
        continue;
      }
      if ("lte" in c) {
        if (v === null || v === undefined || (v as never) > (c.lte as never)) return false;
        continue;
      }
    }
    if ((v ?? null) !== (cond ?? null)) return false;
  }
  return true;
}
