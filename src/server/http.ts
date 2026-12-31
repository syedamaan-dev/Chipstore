import "server-only";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AuthError } from "./auth/guards";
import { DbConflictError } from "./db/store";
import { flattenErrors, type FieldErrors } from "@/lib/validation";

export type ApiSuccess<T> = { ok: true; data: T };
export type ApiFailure = { ok: false; error: { code: string; message: string; fields?: FieldErrors } };
export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

export class AppError extends Error {
  constructor(public code: string, message: string, public status = 400, public fields?: FieldErrors) {
    super(message);
  }
}

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json<ApiSuccess<T>>({ ok: true, data }, init);
}

export function fail(code: string, message: string, status = 400, fields?: FieldErrors) {
  return NextResponse.json<ApiFailure>({ ok: false, error: { code, message, fields } }, { status });
}

/** Centralised error mapping for all route handlers. */
export function handleError(e: unknown) {
  if (e instanceof ZodError) return fail("validation_error", "Please check the highlighted fields.", 422, flattenErrors(e));
  if (e instanceof AppError) return fail(e.code, e.message, e.status, e.fields);
  if (e instanceof AuthError) return fail(e.status === 401 ? "unauthenticated" : "forbidden", e.message, e.status);
  if (e instanceof DbConflictError) return fail("conflict", "This record conflicts with an existing one.", 409);
  console.error("[api] unhandled error", e);
  return fail("internal_error", "Something went wrong on our side. Please try again.", 500);
}

export function route<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A) => {
    try {
      return await fn(...args);
    } catch (e) {
      return handleError(e);
    }
  };
}
