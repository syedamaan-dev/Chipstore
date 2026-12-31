import "server-only";
import { createLocalStore } from "./local-store";
import { createSupabaseStore } from "./supabase-store";
import type { DataStore } from "./store";
import { integrations } from "../config";
import { buildSeed } from "./seed";

const g = globalThis as unknown as { __chipstoreDb?: DataStore };

/** Returns the configured data store (Supabase when configured, else local dev store). */
export function db(): DataStore {
  if (!g.__chipstoreDb) {
    g.__chipstoreDb = integrations.supabase ? createSupabaseStore() : createLocalStore(buildSeed);
  }
  return g.__chipstoreDb;
}

export { DbConflictError } from "./store";
export type * from "./types";
