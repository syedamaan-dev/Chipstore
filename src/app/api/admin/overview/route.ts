import { requirePermission } from "@/server/auth/guards";
import { db } from "@/server/db";
import { ok, route } from "@/server/http";

export const GET = route(async () => {
  await requirePermission("orders:read");
  const [orders, products, bookings, customers, payments, shipments, audit] = await Promise.all([
    db().select("orders", { order: [{ column: "created_at", asc: false }] }),
    db().select("products", { where: { deleted_at: null } }),
    db().select("service_bookings", { order: [{ column: "created_at", asc: false }] }),
    db().select("profiles", { where: { role: "customer" } }),
    db().select("payments"),
    db().select("shipments"),
    db().select("audit_logs", { order: [{ column: "created_at", asc: false }], limit: 25 }),
  ]);

  const paidRevenue = orders
    .filter((o) => o.payment_status === "paid" || o.payment_status === "partially_refunded")
    .reduce((sum, o) => sum + o.total_cents, 0);

  return ok({
    metrics: {
      total_orders: orders.length,
      paid_revenue_cents: paidRevenue,
      total_products: products.length,
      active_bookings: bookings.filter((b) => b.status !== "cancelled" && b.status !== "completed").length,
      total_customers: customers.length,
      total_payments: payments.length,
      total_shipments: shipments.length,
    },
    recent_orders: orders.slice(0, 10),
    recent_bookings: bookings.slice(0, 10),
    audit_logs: audit,
  });
});
