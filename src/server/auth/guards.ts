import "server-only";
import { redirect } from "next/navigation";
import type { Profile, Role } from "../db/types";
import { getCurrentUser } from "./session";

export const STAFF_ROLES: Role[] = ["admin", "staff", "technician"];

/** Fine-grained permissions per role (least privilege). */
const PERMISSIONS = {
  "catalogue:write": ["admin", "staff"],
  "orders:read": ["admin", "staff"],
  "orders:write": ["admin", "staff"],
  "payments:refund": ["admin"],
  "shipments:write": ["admin", "staff"],
  "services:write": ["admin", "staff"],
  "bookings:read": ["admin", "staff", "technician"],
  "bookings:write": ["admin", "staff", "technician"],
  "customers:read": ["admin", "staff"],
  "content:write": ["admin", "staff"],
  "settings:write": ["admin"],
  "staff:manage": ["admin"],
  "audit:read": ["admin"],
  "reviews:moderate": ["admin", "staff"],
} satisfies Record<string, Role[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(user: Pick<Profile, "role"> | null | undefined, permission: Permission): boolean {
  return Boolean(user && (PERMISSIONS[permission] as Role[]).includes(user.role));
}

export function isStaff(user: Pick<Profile, "role"> | null | undefined) {
  return Boolean(user && STAFF_ROLES.includes(user.role));
}

export class AuthError extends Error {
  constructor(public status: 401 | 403, message: string) {
    super(message);
  }
}

/** For API routes / server actions: throws AuthError. */
export async function requireUser(): Promise<Profile> {
  const user = await getCurrentUser();
  if (!user) throw new AuthError(401, "Please sign in to continue.");
  return user;
}

export async function requirePermission(permission: Permission): Promise<Profile> {
  const user = await requireUser();
  if (!can(user, permission)) throw new AuthError(403, "You do not have permission to perform this action.");
  return user;
}

/** For pages: redirects instead of throwing. */
export async function requireUserPage(next: string): Promise<Profile> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

export async function requireStaffPage(next = "/admin"): Promise<Profile> {
  const user = await requireUserPage(next);
  if (!isStaff(user)) redirect("/account?denied=admin");
  return user;
}
