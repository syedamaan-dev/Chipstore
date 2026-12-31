"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useCart } from "./cart-context";
import { formatCAD } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export function CartDrawer() {
  const { cart, isOpen, closeDrawer, updateQty, removeItem, loading, error } = useCart();

  React.useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDrawer();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, closeDrawer]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping cart">
      <div className="fixed inset-0 bg-navy/50 backdrop-blur-[2px] animate-fade-in" onClick={closeDrawer} />
      <div className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl animate-slide-in-right">
        <div className="flex items-center justify-between border-b border-steel px-6 py-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-navy">Your Cart</h2>
            <p className="text-xs text-slate">{cart.item_count} {cart.item_count === 1 ? "item" : "items"}</p>
          </div>
          <button
            onClick={closeDrawer}
            className="rounded-[var(--radius-sm)] p-2 text-slate hover:bg-cloud hover:text-navy"
            aria-label="Close cart"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {error && (
          <div className="mx-6 mt-3 rounded-[var(--radius-sm)] border border-danger/20 bg-danger-50 px-3 py-2 text-xs text-danger">
            {error}
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {cart.lines.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-signal-50 text-signal">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" />
                  <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                </svg>
              </div>
              <p className="font-medium text-ink">Your cart is empty</p>
              <p className="mt-1 text-sm text-slate">Browse smartphones, tablets, wearables, and accessories.</p>
              <Link href="/shop" onClick={closeDrawer} className="mt-5">
                <Button variant="primary">Explore Shop</Button>
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-steel">
              {cart.lines.map((line) => (
                <li key={line.id} className="flex gap-4 py-4">
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-[var(--radius-md)] border border-steel bg-cloud">
                    {line.image_url ? (
                      <Image src={line.image_url} alt={line.image_alt} fill className="object-cover" sizes="80px" />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/products/${line.product_slug}`}
                      onClick={closeDrawer}
                      className="block truncate text-sm font-semibold text-ink hover:text-signal"
                    >
                      {line.product_name}
                    </Link>
                    <p className="text-xs text-slate">{line.variant_name}</p>
                    <p className="mt-1 text-sm font-semibold text-navy">{formatCAD(line.line_total_cents)}</p>
                    {line.issue && <p className="mt-1 text-xs font-medium text-danger">{line.issue}</p>}
                    <div className="mt-2 flex items-center gap-2">
                      <div className="inline-flex items-center rounded-[var(--radius-sm)] border border-steel">
                        <button
                          disabled={loading}
                          onClick={() => updateQty(line.id, line.quantity - 1)}
                          className="h-7 w-7 text-sm font-medium text-navy hover:bg-cloud"
                          aria-label="Decrease quantity"
                        >
                          −
                        </button>
                        <span className="w-7 text-center text-xs font-medium">{line.quantity}</span>
                        <button
                          disabled={loading || line.quantity >= line.available}
                          onClick={() => updateQty(line.id, line.quantity + 1)}
                          className="h-7 w-7 text-sm font-medium text-navy hover:bg-cloud disabled:opacity-40"
                          aria-label="Increase quantity"
                        >
                          +
                        </button>
                      </div>
                      <button
                        disabled={loading}
                        onClick={() => removeItem(line.id)}
                        className="text-xs font-medium text-slate hover:text-danger"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cart.lines.length > 0 && (
          <div className="border-t border-steel bg-cloud px-6 py-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate">Subtotal (CAD)</span>
              <span className="font-display text-lg font-semibold text-navy">{formatCAD(cart.subtotal_cents)}</span>
            </div>
            <p className="mt-1 text-xs text-slate">Shipping rates (Shippo) and Canadian taxes calculated at checkout.</p>
            <div className="mt-4 grid gap-2">
              <Link href="/checkout" onClick={closeDrawer}>
                <Button variant="primary" className="w-full" size="lg">Proceed to Checkout</Button>
              </Link>
              <Link href="/cart" onClick={closeDrawer}>
                <Button variant="outline" className="w-full">View Full Cart</Button>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
