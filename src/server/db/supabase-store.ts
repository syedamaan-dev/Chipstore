import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { TableMap, TableName } from "./types";
import { DbConflictError, type DataStore, type Insert, type SelectOptions, type Where } from "./store";

/**
 * Supabase/PostgreSQL driver. Runs ONLY on the server with the service-role
 * key; every call site performs its own authorisation check first
 * (src/server/auth/guards.ts). RLS policies in the migrations provide
 * defence-in-depth for any anon/authenticated client access.
 */
class SupabaseStore implements DataStore {
  readonly kind = "supabase" as const;
  constructor(private client: SupabaseClient) {}

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private applyWhere(q: any, where?: Record<string, unknown>) {
    for (const [k, cond] of Object.entries(where ?? {})) {
      if (cond !== null && typeof cond === "object" && !Array.isArray(cond)) {
        const c = cond as Record<string, unknown>;
        if ("in" in c) { q = q.in(k, c.in as unknown[]); continue; }
        if ("neq" in c) { q = q.neq(k, c.neq); continue; }
        if ("gte" in c) { q = q.gte(k, c.gte); continue; }
        if ("lte" in c) { q = q.lte(k, c.lte); continue; }
      }
      q = cond === null || cond === undefined ? q.is(k, null) : q.eq(k, cond);
    }
    return q;
  }

  private fail(table: string, error: { code?: string; message: string; details?: string }): never {
    if (error.code === "23505") throw new DbConflictError(table, error.details ?? error.message);
    throw new Error(`[supabase:${table}] ${error.message}`);
  }

  async select<N extends TableName>(table: N, opts: SelectOptions<TableMap[N]> = {}) {
    let q = this.applyWhere(this.client.from(table).select("*"), opts.where as never);
    for (const o of opts.order ?? []) q = q.order(o.column, { ascending: o.asc !== false });
    if (opts.limit) q = q.range(opts.offset ?? 0, (opts.offset ?? 0) + opts.limit - 1);
    const { data, error } = await q;
    if (error) this.fail(table, error);
    return (data ?? []) as TableMap[N][];
  }

  async first<N extends TableName>(table: N, where: Where<TableMap[N]>) {
    const rows = await this.select(table, { where, limit: 1 });
    return rows[0] ?? null;
  }

  async count<N extends TableName>(table: N, where?: Where<TableMap[N]>) {
    const q = this.applyWhere(this.client.from(table).select("id", { count: "exact", head: true }), where as never);
    const { count, error } = await q;
    if (error) this.fail(table, error);
    return count ?? 0;
  }

  async insert<N extends TableName>(table: N, row: Insert<TableMap[N]>) {
    const [r] = await this.insertMany(table, [row]);
    return r;
  }

  async insertMany<N extends TableName>(table: N, rows: Insert<TableMap[N]>[]) {
    const { data, error } = await this.client.from(table).insert(rows as never).select("*");
    if (error) this.fail(table, error);
    return data as TableMap[N][];
  }

  async update<N extends TableName>(table: N, where: Where<TableMap[N]>, patch: Partial<TableMap[N]>) {
    const q = this.applyWhere(this.client.from(table).update(patch as never), where as never);
    const { data, error } = await q.select("*");
    if (error) this.fail(table, error);
    return (data ?? []) as TableMap[N][];
  }

  async remove<N extends TableName>(table: N, where: Where<TableMap[N]>) {
    const q = this.applyWhere(this.client.from(table).delete({ count: "exact" }), where as never);
    const { count, error } = await q;
    if (error) this.fail(table, error);
    return count ?? 0;
  }

  async exclusive<R>(_key: string, fn: () => Promise<R>): Promise<R> {
    // Concurrency guarantees are enforced in PostgreSQL (unique indexes,
    // check constraints and the reserve_slot / decrement_inventory triggers).
    return fn();
  }
}

export function createSupabaseStore(): DataStore {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  return new SupabaseStore(createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }));
}
