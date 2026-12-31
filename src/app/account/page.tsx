import Link from "next/link";
import { requireUserPage } from "@/server/auth/guards";
import { db } from "@/server/db";
import { formatCAD, formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LogoutButton } from "@/components/account/logout-button";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await requireUserPage("/account");
  const [orders, bookings, addresses] = await Promise.all([
    db().select("orders", { where: { user_id: user.id }, order: [{ column: "created_at", asc: false }] }),
    db().select("service_bookings", { where: { user_id: user.id }, order: [{ column: "created_at", asc: false }] }),
    db().select("addresses", { where: { user_id: user.id }, order: [{ column: "created_at", asc: false }] }),
  ]);

  return (
    <div className="container-cs py-12">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-steel pb-6">
        <div>
          <p className="eyebrow">Customer Dashboard</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-navy">
            Welcome, {user.full_name || user.email}
          </h1>
          <p className="mt-1 text-sm text-slate">{user.email} · Role: {user.role}</p>
        </div>
        <div className="flex items-center gap-2">
          {["admin", "staff", "technician"].includes(user.role) && (
            <Link href="/admin"><Button variant="secondary" size="sm">Open Admin</Button></Link>
          )}
          <LogoutButton />
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        {/* Orders */}
        <section className="lg:col-span-2 space-y-4">
          <h2 className="font-display text-xl font-bold text-navy">Order History ({orders.length})</h2>
          {orders.length === 0 ? (
            <div className="rounded-[var(--radius-lg)] border border-steel bg-cloud p-6 text-sm text-slate">
              You have no orders yet. <Link href="/shop" className="font-semibold text-signal hover:underline">Start shopping →</Link>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((o) => (
                <Link
                  key={o.id}
                  href={`/checkout/confirmation/${o.id}?token=${encodeURIComponent(o.access_token)}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-steel bg-white p-4 hover:border-signal"
                >
                  <div>
                    <p className="font-mono text-sm font-bold text-navy">{o.order_number}</p>
                    <p className="text-xs text-slate">{formatDate(o.created_at)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge tone={o.payment_status === "paid" ? "care" : "warning"}>{o.payment_status}</Badge>
                    <span className="font-display font-bold text-navy">{formatCAD(o.total_cents)}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}

          <h2 className="pt-6 font-display text-xl font-bold text-navy">Phone Care Bookings ({bookings.length})</h2>
          {bookings.length === 0 ? (
            <div className="rounded-[var(--radius-lg)] border border-steel bg-cloud p-6 text-sm text-slate">
              No service requests yet. <Link href="/booking" className="font-semibold text-care-700 hover:underline">Book Phone Care →</Link>
            </div>
          ) : (
            <div className="space-y-3">
              {bookings.map((b) => (
                <Link
                  key={b.id}
                  href={`/booking/confirmation/${b.id}?token=${encodeURIComponent(b.access_token)}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-steel bg-white p-4 hover:border-care"
                >
                  <div>
                    <p className="font-mono text-sm font-bold text-navy">{b.reference}</p>
                    <p className="text-xs text-slate">{formatDate(b.created_at)} · {b.mode}</p>
                  </div>
                  <Badge tone="care">{b.status}</Badge>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Addresses */}
        <aside className="space-y-4">
          <h2 className="font-display text-xl font-bold text-navy">Saved Addresses ({addresses.length})</h2>
          {addresses.length === 0 ? (
            <div className="rounded-[var(--radius-lg)] border border-steel bg-cloud p-5 text-sm text-slate">
              No saved addresses yet.
            </div>
          ) : (
            addresses.map((a) => (
              <div key={a.id} className="rounded-[var(--radius-md)] border border-steel bg-white p-4 text-sm">
                <p className="font-semibold text-navy">{a.full_name}</p>
                <p className="text-slate">{a.line1}{a.line2 ? `, ${a.line2}` : ""}</p>
                <p className="text-slate">{a.city}, {a.province} {a.postal_code}</p>
              </div>
            ))
          )}
        </aside>
      </div>
    </div>
  );
}
