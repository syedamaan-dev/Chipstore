"use client";

import * as React from "react";

export interface CartLineDTO {
  id: string;
  variant_id: string;
  product_id: string;
  product_slug: string;
  product_name: string;
  variant_name: string;
  image_url: string | null;
  image_alt: string;
  unit_price_cents: number;
  quantity: number;
  available: number;
  line_total_cents: number;
  purchasable: boolean;
  issue: string | null;
}

export interface CartDTO {
  id: string | null;
  lines: CartLineDTO[];
  item_count: number;
  subtotal_cents: number;
  has_issues: boolean;
}

const EMPTY_CART: CartDTO = { id: null, lines: [], item_count: 0, subtotal_cents: 0, has_issues: false };

interface CartContextValue {
  cart: CartDTO;
  loading: boolean;
  isOpen: boolean;
  error: string | null;
  openDrawer: () => void;
  closeDrawer: () => void;
  refresh: () => Promise<void>;
  addItem: (variantId: string, quantity?: number) => Promise<boolean>;
  updateQty: (itemId: string, quantity: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
}

const CartContext = React.createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = React.useState<CartDTO>(EMPTY_CART);
  const [loading, setLoading] = React.useState(false);
  const [isOpen, setIsOpen] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const refresh = React.useCallback(async () => {
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      const json = await res.json();
      if (json?.ok && json.data) setCart(json.data);
    } catch {
      /* ignore transient fetch failure on mount */
    }
  }, []);

  React.useEffect(() => {
    refresh();
  }, [refresh]);

  const addItem = React.useCallback(async (variantId: string, quantity = 1) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variant_id: variantId, quantity }),
      });
      const json = await res.json();
      if (!json?.ok) {
        setError(json?.error?.message ?? "Could not add item to cart.");
        return false;
      }
      setCart(json.data);
      setIsOpen(true);
      return true;
    } catch {
      setError("Network error while adding item.");
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const updateQty = React.useCallback(async (itemId: string, quantity: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/cart/${encodeURIComponent(itemId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity }),
      });
      const json = await res.json();
      if (!json?.ok) {
        setError(json?.error?.message ?? "Could not update quantity.");
        return;
      }
      setCart(json.data);
    } finally {
      setLoading(false);
    }
  }, []);

  const removeItem = React.useCallback(async (itemId: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/cart/${encodeURIComponent(itemId)}`, { method: "DELETE" });
      const json = await res.json();
      if (json?.ok) setCart(json.data);
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        isOpen,
        error,
        openDrawer: () => setIsOpen(true),
        closeDrawer: () => setIsOpen(false),
        refresh,
        addItem,
        updateQty,
        removeItem,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = React.useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
