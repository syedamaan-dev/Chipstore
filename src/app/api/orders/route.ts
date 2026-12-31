import { requireUser } from "@/server/auth/guards";
import { db } from "@/server/db";
import { ok, route } from "@/server/http";

export const GET = route(async () => {
  const user = await requireUser();
  const orders = await db().select("orders", {
    where: { user_id: user.id },
    order: [{ column: "created_at", asc: false }],
  });
  return ok(orders);
});
