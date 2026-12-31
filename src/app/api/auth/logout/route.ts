import { signOut } from "@/server/auth/session";
import { ok, route } from "@/server/http";

export const POST = route(async () => {
  await signOut();
  return ok({ signed_out: true });
});
