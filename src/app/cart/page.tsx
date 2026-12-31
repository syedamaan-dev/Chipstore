"use client";

import Link from "next/link";
import Image from "next/image";
import { useCart } from "@/components/cart/cart-context";
import { formatCAD } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export default function CartPage() {
  const { cart, loading, error, updateQty, removeItem } = useCart();

  return (
    <div className="container-cs py-10">
      <h1 className="font-display text-3xl font-bold text-navy">Shopping Cart</h1>
      <p className="mt-1 text-sm text-slate">{cart.item_count} {cart.item_count === 1 ? "item" : "items"} in your cart.</p>

      {error && (
        <div className="mt-4 rounded-[var(--radius-md)] border border-danger/20 bg-danger-50 p-3 text-sm text-danger">
          {error}
        </div>
      )}

      {cart.lines.length === 0 ? (
        <div className="mt-8 rounded-[var(--radius-lg)] border border-steel bg-cloud p-12 text-center">
          <h2 className="font-display text-xl font-semibold text-navy">Your cart is empty</h2>
          <p className="mt-2 text-sm text-slate">Add products from the shop to get started.</p>
          <Link href="/shop" className="mt-6 inline-block">
            <Button variant="primary" size="lg">Browse Shop</Button>
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2 divide-y divide-steel rounded-[var(--radius-lg)] border border-steel bg-white">
            {cart.lines.map((line) => (
              <div key={line.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
                <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-[var(--radius-md)] border border-steel bg-cloud">
                  {line.image_url && <Image src={line.image_url} alt={line.image_alt} fill className="object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <Link href={`/products/${line.product_slug}`} className="font-display text-base font-semibold text-navy hover:text-signal">
                    {line.product_name}
                  </Link>
                  <p className="text-sm text-slate">{line.variant_name}</p>
                  <p className="mt-1 text-sm font-medium text-ink">{formatCAD(line.unit_price_cents)} each</p>
                  {line.issue && <p className="mt-1 text-xs font-medium text-danger">{line.issue}</p>}
                </div>
                <div className="flex items-center gap-4">
                  <div className="inline-flex items-center rounded-[var(--radius-md)] border border-steel">
                    <button disabled={loading} onClick={() => updateQty(line.id, line.quantity - 1)} className="h-9 w-9 text-navy hover:bg-cloud">−</button>
                    <span className="w-9 text-center text-sm font-medium">{line.quantity}</span>
                    <button disabled={loading || line.quantity >= line.available} onClick={() => updateQty(line.id, line.quantity + 1)} className="h-9 w-9 text-navy hover:bg-cloud disabled:opacity-40">+</button>
                  </div>
                  <div className="w-24 text-right font-display font-bold text-navy">{formatCAD(line.line_total_cents)}</div>
                  <button disabled={loading} onClick={() => removeItem(line.id)} className="text-xs font-medium text-slate hover:text-danger">Remove</button>
                </div>
              </div>
            ))}
          </div>

          <div className="h-fit rounded-[var(--radius-lg)] border border-steel bg-cloud p-6">
            <h2 className="font-display text-lg font-bold text-navy">Order Summary</h2>
            <div className="mt-4 flex justify-between text-sm">
              <span className="text-slate">Subtotal (CAD)</span>
              <span className="font-semibold text-navy">{formatCAD(cart.subtotal_cents)}</span>
            </div>
            <p className="mt-2 text-xs text-slate">
              Canadian shipping rates (Shippo) and provincial sales tax are calculated at checkout.
            </p>
            <Link href="/checkout" className="mt-6 block">
              <Button variant="primary" size="lg" className="w-full" disabled={cart.has_issues}>
                Proceed to Checkout
              </Button>
            </Link>
            <Link href="/shop" className="mt-3 block">
              <Button variant="outline" className="w-full">Continue Shopping</Button>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
