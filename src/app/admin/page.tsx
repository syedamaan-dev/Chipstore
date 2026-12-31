import Link from "next/link";
import { requireStaffPage } from "@/server/auth/guards";
import { db } from "@/server/db";
import { formatCAD, formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { QuickBookingStatus, QuickOrderTracking } from "@/components/admin/admin-actions";
import { LogoutButton } from "@/components/account/logout-button";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await requireStaffPage("/admin");
  const [orders, products, categories, bookings, customers, payments, shipments, services, pages, auditLogs] =
    await Promise.all([
      db().select("orders", { order: [{ column: "created_at", asc: false }] }),
      db().select("products", { where: { deleted_at: null }, order: [{ column: "created_at", asc: false }] }),
      db().select("categories", { order: [{ column: "sort_order" }] }),
      db().select("service_bookings", { order: [{ column: "created_at", asc: false }] }),
      db().select("profiles", { where: { role: "customer" } }),
      db().select("payments"),
      db().select("shipments"),
      db().select("services"),
      db().select("content_pages"),
      db().select("audit_logs", { order: [{ column: "created_at", asc: false }], limit: 15 }),
    ]);

  const paidRevenue = orders
    .filter((o) => o.payment_status === "paid" || o.payment_status === "partially_refunded")
    .reduce((sum, o) => sum + o.total_cents, 0);

  return (
    <div className="container-cs py-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-steel pb-6">
        <div>
          <p className="eyebrow">Operations Portal</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-navy">CHIPSTORE Admin</h1>
          <p className="mt-1 text-sm text-slate">Signed in as {user.email} ({user.role})</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/design-lab" className="text-xs font-semibold text-signal hover:underline">Design Lab</Link>
          <LogoutButton />
        </div>
      </div>

      {/* KPI Metrics (genuine database counts) */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Paid Revenue (CAD)", value: formatCAD(paidRevenue) },
          { label: "Orders", value: String(orders.length) },
          { label: "Products", value: String(products.length) },
          { label: "Service Bookings", value: String(bookings.length) },
          { label: "Categories", value: String(categories.length) },
          { label: "Customers", value: String(customers.length) },
          { label: "Payments", value: String(payments.length) },
          { label: "Shipments", value: String(shipments.length) },
        ].map((m) => (
          <div key={m.label} className="rounded-[var(--radius-md)] border border-steel bg-cloud p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate">{m.label}</p>
            <p className="mt-2 font-display text-2xl font-bold text-navy">{m.value}</p>
          </div>
        ))}
      </div>

      {/* Orders Table */}
      <section className="mt-12">
        <h2 className="font-display text-xl font-bold text-navy">Recent Orders</h2>
        <div className="mt-4 overflow-x-auto rounded-[var(--radius-lg)] border border-steel bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-steel bg-cloud text-xs font-semibold uppercase tracking-wider text-slate">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Fulfillment</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Add Tracking</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-steel">
              {orders.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-6 text-center text-slate">No orders yet.</td></tr>
              ) : (
                orders.slice(0, 15).map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3 font-mono font-semibold text-navy">{o.order_number}</td>
                    <td className="px-4 py-3 text-ink">{o.customer_name}<span className="block text-xs text-slate">{o.email}</span></td>
                    <td className="px-4 py-3"><Badge tone={o.payment_status === "paid" ? "care" : "warning"}>{o.payment_status}</Badge></td>
                    <td className="px-4 py-3 text-xs text-slate">{o.fulfillment_status}</td>
                    <td className="px-4 py-3 font-semibold text-navy">{formatCAD(o.total_cents)}</td>
                    <td className="px-4 py-3"><QuickOrderTracking orderId={o.id} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bookings Table */}
      <section className="mt-12">
        <h2 className="font-display text-xl font-bold text-navy">Phone Care Bookings</h2>
        <div className="mt-4 overflow-x-auto rounded-[var(--radius-lg)] border border-steel bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-steel bg-cloud text-xs font-semibold uppercase tracking-wider text-slate">
              <tr>
                <th className="px-4 py-3">Ref</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-steel">
              {bookings.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-6 text-center text-slate">No bookings yet.</td></tr>
              ) : (
                bookings.slice(0, 15).map((b) => (
                  <tr key={b.id}>
                    <td className="px-4 py-3 font-mono font-semibold text-navy">{b.reference}</td>
                    <td className="px-4 py-3 text-ink">{b.customer_name}<span className="block text-xs text-slate">{b.email}</span></td>
                    <td className="px-4 py-3 capitalize text-slate">{b.mode}</td>
                    <td className="px-4 py-3 text-xs text-slate">{formatDate(b.created_at)}</td>
                    <td className="px-4 py-3"><QuickBookingStatus bookingId={b.id} currentStatus={b.status} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Catalogue / Services / Content / Audit */}
      <div className="mt-12 grid gap-6 lg:grid-cols-2">
        <section className="rounded-[var(--radius-lg)] border border-steel bg-white p-6">
          <h2 className="font-display text-lg font-bold text-navy">Catalogue &amp; Content Summary</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate">
            <li>Active Products: <strong className="text-navy">{products.filter((p) => p.status === "active").length}</strong></li>
            <li>Categories: <strong className="text-navy">{categories.length}</strong></li>
            <li>Phone Care Services: <strong className="text-navy">{services.length}</strong></li>
            <li>Content / Policy Pages: <strong className="text-navy">{pages.length}</strong></li>
          </ul>
        </section>

        <section className="rounded-[var(--radius-lg)] border border-steel bg-white p-6">
          <h2 className="font-display text-lg font-bold text-navy">Audit History</h2>
          {auditLogs.length === 0 ? (
            <p className="mt-3 text-sm text-slate">No audit events recorded yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-steel text-xs">
              {auditLogs.map((l) => (
                <li key={l.id} className="py-2">
                  <span className="font-semibold text-navy">{l.action}</span> — {l.entity} ({l.actor_email ?? "system"})
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
