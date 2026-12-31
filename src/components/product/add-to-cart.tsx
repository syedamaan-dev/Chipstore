"use client";

import * as React from "react";
import { useCart } from "@/components/cart/cart-context";
import { formatCAD } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export interface VariantDTO {
  id: string;
  sku: string;
  name: string;
  price_cents: number;
  compare_at_cents: number | null;
  available: number;
  in_stock: boolean;
}

export function AddToCartPanel({ variants }: { variants: VariantDTO[] }) {
  const { addItem, loading } = useCart();
  const [selectedId, setSelectedId] = React.useState(
    variants.find((v) => v.in_stock)?.id ?? variants[0]?.id ?? "",
  );
  const [qty, setQty] = React.useState(1);

  const selected = variants.find((v) => v.id === selectedId) ?? variants[0];
  if (!selected) return null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-baseline gap-3">
        <span className="font-display text-3xl font-bold text-navy">{formatCAD(selected.price_cents)}</span>
        {selected.compare_at_cents && selected.compare_at_cents > selected.price_cents && (
          <span className="text-base text-slate line-through">{formatCAD(selected.compare_at_cents)}</span>
        )}
        <span className="text-xs font-medium uppercase tracking-wider text-slate">CAD</span>
      </div>

      <div>
        {selected.in_stock ? (
          <Badge tone={selected.available <= 3 ? "warning" : "care"}>
            {selected.available <= 3 ? `Only ${selected.available} left` : `In stock (${selected.available})`}
          </Badge>
        ) : (
          <Badge tone="danger">Out of stock</Badge>
        )}
        <span className="ml-3 text-xs text-slate">SKU: {selected.sku}</span>
      </div>

      {variants.length > 1 && (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate">Select Option</p>
          <div className="flex flex-wrap gap-2">
            {variants.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => {
                  setSelectedId(v.id);
                  setQty(1);
                }}
                className={`rounded-[var(--radius-md)] border px-3.5 py-2 text-sm font-medium transition-colors ${
                  v.id === selected.id
                    ? "border-signal bg-signal-50 text-signal"
                    : "border-steel bg-white text-ink hover:border-signal"
                } ${!v.in_stock ? "opacity-50" : ""}`}
              >
                {v.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center gap-3 pt-2">
        <div className="inline-flex h-12 items-center rounded-[var(--radius-md)] border border-steel bg-white">
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            className="h-full w-10 text-lg text-navy hover:bg-cloud"
            aria-label="Decrease quantity"
          >
            −
          </button>
          <span className="w-10 text-center text-sm font-semibold">{qty}</span>
          <button
            type="button"
            onClick={() => setQty((q) => Math.min(Math.max(1, selected.available), q + 1))}
            className="h-full w-10 text-lg text-navy hover:bg-cloud"
            aria-label="Increase quantity"
          >
            +
          </button>
        </div>

        <Button
          variant="primary"
          size="lg"
          className="flex-1"
          disabled={!selected.in_stock || loading}
          onClick={() => addItem(selected.id, qty)}
        >
          {selected.in_stock ? (loading ? "Adding..." : "Add to Cart") : "Out of Stock"}
        </Button>
      </div>
    </div>
  );
}
