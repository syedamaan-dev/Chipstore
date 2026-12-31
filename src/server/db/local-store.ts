import "server-only";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { TableMap, TableName } from "./types";
import { DbConflictError, matchesWhere, UNIQUE_CONSTRAINTS, type DataStore, type Insert, type SelectOptions, type Where } from "./store";

type Db = { [K in TableName]?: TableMap[K][] } & { __meta?: { seeded_at: string; version: number } };

const DB_VERSION = 1;

/**
 * Local development driver: a JSON document persisted under .data/.
 * Used automatically when Supabase is not configured so that the full
 * application (cart, checkout, bookings, admin) is testable offline.
 * NOT intended for production — see docs/DEPLOYMENT_GUIDE.md.
 */
class LocalStore implements DataStore {
  readonly kind = "local" as const;
  private db: Db | null = null;
  private loading: Promise<Db> | null = null;
  private writeChain: Promise<void> = Promise.resolve();
  private locks = new Map<string, Promise<unknown>>();

  constructor(private file: string | null, private seed: () => Promise<Db>) {}

  private async load(): Promise<Db> {
    if (this.db) return this.db;
    if (!this.loading) {
      this.loading = (async () => {
        if (this.file) {
          try {
            const raw = await fs.readFile(this.file, "utf8");
            const parsed = JSON.parse(raw) as Db;
            if (parsed.__meta?.version === DB_VERSION) {
              this.db = parsed;
              return parsed;
            }
          } catch {
            /* first run — seed below */
          }
        }
        const seeded = await this.seed();
        seeded.__meta = { seeded_at: new Date().toISOString(), version: DB_VERSION };
        this.db = seeded;
        await this.persist();
        return seeded;
      })();
    }
    return this.loading;
  }

  private persist(): Promise<void> {
    if (!this.file) return Promise.resolve();
    const file = this.file;
    this.writeChain = this.writeChain.then(async () => {
      await fs.mkdir(path.dirname(file), { recursive: true });
      const tmp = `${file}.${process.pid}.tmp`;
      await fs.writeFile(tmp, JSON.stringify(this.db));
      await fs.rename(tmp, file);
    });
    return this.writeChain;
  }

  private rows<N extends TableName>(db: Db, table: N): TableMap[N][] {
    if (!db[table]) (db as Record<string, unknown>)[table] = [];
    return db[table] as TableMap[N][];
  }

  private assertUnique<N extends TableName>(table: N, all: TableMap[N][], row: TableMap[N]) {
    for (const cols of UNIQUE_CONSTRAINTS[table] ?? []) {
      const r = row as unknown as Record<string, unknown>;
      if (cols.some((c) => r[c] === null || r[c] === undefined)) continue;
      const clash = all.find((o) => {
        const x = o as unknown as Record<string, unknown>;
        return x.id !== r.id && cols.every((c) => x[c] === r[c]);
      });
      if (clash) throw new DbConflictError(table, cols.join("+"));
    }
  }

  async select<N extends TableName>(table: N, opts: SelectOptions<TableMap[N]> = {}) {
    const db = await this.load();
    let out = this.rows(db, table).filter((r) => matchesWhere(r as never, opts.where as never));
    if (opts.order?.length) {
      out = [...out].sort((a, b) => {
        for (const o of opts.order!) {
          const av = (a as never)[o.column] as unknown as string | number;
          const bv = (b as never)[o.column] as unknown as string | number;
          if (av === bv) continue;
          const cmp = av > bv ? 1 : -1;
          return o.asc === false ? -cmp : cmp;
        }
        return 0;
      });
    }
    const start = opts.offset ?? 0;
    out = out.slice(start, opts.limit ? start + opts.limit : undefined);
    return structuredClone(out);
  }

  async first<N extends TableName>(table: N, where: Where<TableMap[N]>) {
    const [row] = await this.select(table, { where, limit: 1 });
    return row ?? null;
  }

  async count<N extends TableName>(table: N, where?: Where<TableMap[N]>) {
    const db = await this.load();
    return this.rows(db, table).filter((r) => matchesWhere(r as never, where as never)).length;
  }

  async insert<N extends TableName>(table: N, row: Insert<TableMap[N]>) {
    const [r] = await this.insertMany(table, [row]);
    return r;
  }

  async insertMany<N extends TableName>(table: N, rows: Insert<TableMap[N]>[]) {
    const db = await this.load();
    const all = this.rows(db, table);
    const now = new Date().toISOString();
    const created = rows.map((r) => ({ id: randomUUID(), created_at: now, updated_at: now, ...r }) as unknown as TableMap[N]);
    for (const c of created) {
      this.assertUnique(table, [...all, ...created.filter((x) => x !== c)], c);
    }
    all.push(...structuredClone(created));
    await this.persist();
    return created;
  }

  async update<N extends TableName>(table: N, where: Where<TableMap[N]>, patch: Partial<TableMap[N]>) {
    const db = await this.load();
    const all = this.rows(db, table);
    const now = new Date().toISOString();
    const changed: TableMap[N][] = [];
    for (let i = 0; i < all.length; i++) {
      if (!matchesWhere(all[i] as never, where as never)) continue;
      const next = { ...all[i], ...patch } as TableMap[N];
      if ("updated_at" in (next as object)) (next as unknown as Record<string, unknown>).updated_at = now;
      this.assertUnique(table, all, next);
      all[i] = next;
      changed.push(structuredClone(next));
    }
    if (changed.length) await this.persist();
    return changed;
  }

  async remove<N extends TableName>(table: N, where: Where<TableMap[N]>) {
    const db = await this.load();
    const all = this.rows(db, table);
    const keep = all.filter((r) => !matchesWhere(r as never, where as never));
    const removed = all.length - keep.length;
    (db as Record<string, unknown>)[table] = keep;
    if (removed) await this.persist();
    return removed;
  }

  async exclusive<R>(key: string, fn: () => Promise<R>): Promise<R> {
    const prev = this.locks.get(key) ?? Promise.resolve();
    let release!: () => void;
    const next = new Promise<void>((r) => (release = r));
    const chained = prev.then(() => next);
    this.locks.set(key, chained);
    await prev;
    try {
      return await fn();
    } finally {
      release();
      if (this.locks.get(key) === chained) this.locks.delete(key);
    }
  }
}

export function createLocalStore(seed: () => Promise<Db>): DataStore {
  const configured = process.env.LOCAL_DB_PATH;
  const file = configured === ":memory:" ? null : path.resolve(process.cwd(), configured || ".data/chipstore-db.json");
  return new LocalStore(file, seed);
}

export type { Db as LocalDb };
