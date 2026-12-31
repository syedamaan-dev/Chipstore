import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { cache } from "react";
import { config, integrations } from "../config";
import { db, DbConflictError } from "../db";
import type { Profile } from "../db/types";
import { hashPassword, verifyPassword } from "./password";

const SESSION_COOKIE = "cs_session";
const SESSION_TTL_S = 60 * 60 * 24 * 14;

function sign(payload: string) {
  return createHmac("sha256", config.sessionSecret).update(payload).digest("base64url");
}

function encodeSession(userId: string) {
  const payload = `${userId}.${Math.floor(Date.now() / 1000) + SESSION_TTL_S}`;
  return `${payload}.${sign(payload)}`;
}

function decodeSession(token: string | undefined): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [uid, exp, sig] = parts;
  const expected = sign(`${uid}.${exp}`);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  if (Number(exp) < Date.now() / 1000) return null;
  return uid;
}

async function supabaseAuthClient() {
  const store = await cookies();
  return createServerClient(config.supabase.url!, config.supabase.anonKey!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          /* called from a Server Component — middleware refreshes the session */
        }
      },
    },
  });
}

/** Returns the signed-in user's profile (memoised per request). */
export const getCurrentUser = cache(async (): Promise<Profile | null> => {
  if (integrations.supabase) {
    const sb = await supabaseAuthClient();
    const { data } = await sb.auth.getUser();
    if (!data.user) return null;
    return db().first("profiles", { id: data.user.id });
  }
  const store = await cookies();
  const uid = decodeSession(store.get(SESSION_COOKIE)?.value);
  if (!uid) return null;
  return db().first("profiles", { id: uid });
});

export type AuthResult = { ok: true; user: Profile } | { ok: false; error: string };

export async function signIn(email: string, password: string): Promise<AuthResult> {
  const normalised = email.trim().toLowerCase();
  if (integrations.supabase) {
    const sb = await supabaseAuthClient();
    const { data, error } = await sb.auth.signInWithPassword({ email: normalised, password });
    if (error || !data.user) return { ok: false, error: "Email or password is incorrect." };
    const profile = await db().first("profiles", { id: data.user.id });
    if (!profile) return { ok: false, error: "Account profile is missing. Contact support." };
    return { ok: true, user: profile };
  }
  const profile = await db().first("profiles", { email: normalised });
  const cred = profile ? await db().first("local_credentials", { user_id: profile.id }) : null;
  // Always run a hash comparison to keep timing uniform.
  const valid = await verifyPassword(password, cred?.password_hash ?? "scrypt$AAAAAAAAAAAAAAAAAAAAAA==$AAAA");
  if (!profile || !cred || !valid) return { ok: false, error: "Email or password is incorrect." };
  await setLocalSession(profile.id);
  return { ok: true, user: profile };
}

export async function signUp(input: { email: string; password: string; fullName: string }): Promise<AuthResult> {
  const email = input.email.trim().toLowerCase();
  if (integrations.supabase) {
    const sb = await supabaseAuthClient();
    const { data, error } = await sb.auth.signUp({ email, password: input.password, options: { data: { full_name: input.fullName } } });
    if (error || !data.user) return { ok: false, error: error?.message ?? "Unable to create the account." };
    // Profile row is created by the handle_new_user trigger (see migrations).
    const profile = (await db().first("profiles", { id: data.user.id })) ?? {
      id: data.user.id, email, full_name: input.fullName, phone: null, role: "customer" as const, is_demo: false,
      created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    };
    return { ok: true, user: profile };
  }
  try {
    const profile = await db().insert("profiles", { email, full_name: input.fullName, phone: null, role: "customer", is_demo: false });
    await db().insert("local_credentials", { user_id: profile.id, password_hash: await hashPassword(input.password) });
    await setLocalSession(profile.id);
    return { ok: true, user: profile };
  } catch (e) {
    if (e instanceof DbConflictError) return { ok: false, error: "An account with this email already exists." };
    throw e;
  }
}

export async function changePassword(userId: string, current: string, next: string): Promise<{ ok: boolean; error?: string }> {
  if (integrations.supabase) {
    const sb = await supabaseAuthClient();
    const { error } = await sb.auth.updateUser({ password: next });
    return error ? { ok: false, error: error.message } : { ok: true };
  }
  const cred = await db().first("local_credentials", { user_id: userId });
  if (!cred || !(await verifyPassword(current, cred.password_hash))) return { ok: false, error: "Current password is incorrect." };
  await db().update("local_credentials", { user_id: userId }, { password_hash: await hashPassword(next) });
  return { ok: true };
}

export async function signOut() {
  if (integrations.supabase) {
    const sb = await supabaseAuthClient();
    await sb.auth.signOut();
    return;
  }
  (await cookies()).delete(SESSION_COOKIE);
}

async function setLocalSession(userId: string) {
  (await cookies()).set(SESSION_COOKIE, encodeSession(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: config.isProduction,
    path: "/",
    maxAge: SESSION_TTL_S,
  });
}
