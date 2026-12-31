import "server-only";
import { cookies } from "next/headers";
import { config } from "../config";
import { db } from "../db";
import { AppError } from "../http";
import { getCurrentUser } from "../auth/session";

const CART_COOKIE = "cs_cart";
export const MAX_LINE_QTY = 10;

export interface CartLine {
  id: string;
  variant_id: string;
  product_id: string;
  product_slug: string;
  product_name: string;
  variant_name: string;
  options: Record<string, string>;
  sibling_variants: { id: string; name: string; in_stock: boolean; price_cents: number }[];
  image_url: string | null;
  image_alt: string;
  unit_price_cents: number;
  quantity: number;
  available: number;
  line_total_cents: number;
  purchasable: boolean;
  issue: string | null;
}

export interface CartView {
  id: string | null;
  lines: CartLine[];
  item_count: number;
  subtotal_cents: number;
  has_issues: boolean;
}

async function readCartId(): Promise<string | null> {
  return (await cookies()).get(CART_COOKIE)?.value ?? null;
}

async function ensureCart(): Promise<string> {
  const existing = await readCartId();
  if (existing && (await db().first("carts", { id: existing }))) return existing;
  const user = await getCurrentUser();
  const cart = await db().insert("carts", { user_id: user?.id ?? null });
  (await cookies()).set(CART_COOKIE, cart.id, { httpOnly: true, sameSite: "lax", secure: config.isProduction, path: "/", maxAge: 60 * 60 * 24 * 30 });
  return cart.id;
}

/** Builds the cart exclusively from trusted database prices and stock. */
export async function buildCartView(cartId: string | null): Promise<CartView> {
  if (!cartId) return { id: null, lines: [], item_count: 0, subtotal_cents: 0, has_issues: false };
  const store = db();
  const items = await store.select("cart_items", { where: { cart_id: cartId }, order: [{ column: "created_at" }] });
  if (!items.length) return { id: cartId, lines: [], item_count: 0, subtotal_cents: 0, has_issues: false };
  const variants = await store.select("product_variants", { where: { id: { in: items.map((i) => i.variant_id) } } });
  const productIds = Array.from(new Set(variants.map((v) => v.product_id)));
  const [products, images, allVariants] = await Promise.all([
    store.select("products", { where: { id: { in: productIds } } }),
    store.select("product_images", { where: { product_id: { in: productIds } }, order: [{ column: "sort_order" }] }),
    store.select("product_variants", { where: { product_id: { in: productIds }, is_active: true }, order: [{ column: "sort_order" }] }),
  ]);
  const inventory = await store.select("inventory", { where: { variant_id: { in: allVariants.map((v) => v.id).concat(items.map((i) => i.variant_id)) } } });
  const stock = new Map(inventory.map((i) => [i.variant_id, Math.max(0, i.quantity)]));

  const lines: CartLine[] = [];
  for (const item of items) {
    const v = variants.find((x) => x.id === item.variant_id);
    const p = v && products.find((x) => x.id === v.product_id);
    if (!v || !p) continue;
    const available = stock.get(v.id) ?? 0;
    let issue: string | null = null;
    if (p.status !== "active" || p.deleted_at || !v.is_active) issue = "This item is no longer available.";
    else if (available === 0) issue = "Out of stock.";
    else if (item.quantity > available) issue = `Only ${available} available.`;
    const img = images.find((i) => i.product_id === p.id);
    lines.push({
      id: item.id,
      variant_id: v.id,
      product_id: p.id,
      product_slug: p.slug,
      product_name: p.name,
      variant_name: v.name,
      options: v.options,
      sibling_variants: allVariants.filter((x) => x.product_id === p.id).map((x) => ({ id: x.id, name: x.name, in_stock: (stock.get(x.id) ?? 0) > 0, price_cents: x.price_cents })),
      image_url: img?.url ?? null,
      image_alt: img?.alt ?? p.name,
      unit_price_cents: v.price_cents,
      quantity: item.quantity,
      available,
      line_total_cents: v.price_cents * item.quantity,
      purchasable: issue === null,
      issue,
    });
  }
  const purchasable = lines.filter((l) => l.purchasable);
  return {
    id: cartId,
    lines,
    item_count: lines.reduce((n, l) => n + l.quantity, 0),
    subtotal_cents: purchasable.reduce((n, l) => n + l.line_total_cents, 0),
    has_issues: lines.some((l) => !l.purchasable),
  };
}

export async function getCart(): Promise<CartView> {
  return buildCartView(await readCartId());
}

async function assertVariantPurchasable(variantId: string, quantity: number) {
  const v = await db().first("product_variants", { id: variantId });
  if (!v || !v.is_active) throw new AppError("invalid_variant", "Please choose an available option.", 422);
  const p = await db().first("products", { id: v.product_id });
  if (!p || p.status !== "active" || p.deleted_at) throw new AppError("unavailable", "This product is not available.", 422);
  const inv = await db().first("inventory", { variant_id: variantId });
  const available = Math.max(0, inv?.quantity ?? 0);
  if (available < 1) throw new AppError("out_of_stock", "Sorry, this option is out of stock.", 409);
  if (quantity > available) throw new AppError("insufficient_stock", `Only ${available} available.`, 409);
}

export async function addToCart(variantId: string, quantity: number) {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_LINE_QTY) throw new AppError("invalid_quantity", "Invalid quantity.", 422);
  const cartId = await ensureCart();
  const existing = await db().first("cart_items", { cart_id: cartId, variant_id: variantId });
  const nextQty = Math.min(MAX_LINE_QTY, (existing?.quantity ?? 0) + quantity);
  await assertVariantPurchasable(variantId, nextQty);
  if (existing) await db().update("cart_items", { id: existing.id }, { quantity: nextQty });
  else await db().insert("cart_items", { cart_id: cartId, variant_id: variantId, quantity: nextQty });
  await db().update("carts", { id: cartId }, {});
  return buildCartView(cartId);
}

async function ownedItem(itemId: string) {
  const cartId = await readCartId();
  const item = cartId ? await db().first("cart_items", { id: itemId, cart_id: cartId }) : null;
  if (!item || !cartId) throw new AppError("not_found", "Cart item not found.", 404);
  return { item, cartId };
}

export async function updateCartItem(itemId: string, patch: { quantity?: number; variant_id?: string }) {
  const { item, cartId } = await ownedItem(itemId);
  if (patch.quantity !== undefined && patch.quantity <= 0) {
    await db().remove("cart_items", { id: item.id });
    return buildCartView(cartId);
  }
  const qty = patch.quantity ?? item.quantity;
  if (!Number.isInteger(qty) || qty > MAX_LINE_QTY) throw new AppError("invalid_quantity", `Maximum ${MAX_LINE_QTY} per item.`, 422);
  if (patch.variant_id && patch.variant_id !== item.variant_id) {
    const target = await db().first("product_variants", { id: patch.variant_id });
    const current = await db().first("product_variants", { id: item.variant_id });
    if (!target || !current || target.product_id !== current.product_id) throw new AppError("invalid_variant", "That option does not belong to this product.", 422);
    const clash = await db().first("cart_items", { cart_id: cartId, variant_id: patch.variant_id });
    const merged = Math.min(MAX_LINE_QTY, qty + (clash?.quantity ?? 0));
    await assertVariantPurchasable(patch.variant_id, merged);
    if (clash) {
      await db().update("cart_items", { id: clash.id }, { quantity: merged });
      await db().remove("cart_items", { id: item.id });
    } else {
      await db().update("cart_items", { id: item.id }, { variant_id: patch.variant_id, quantity: qty });
    }
    return buildCartView(cartId);
  }
  if (qty > item.quantity) await assertVariantPurchasable(item.variant_id, qty);
  await db().update("cart_items", { id: item.id }, { quantity: qty });
  return buildCartView(cartId);
}

export async function removeCartItem(itemId: string) {
  const { item, cartId } = await ownedItem(itemId);
  await db().remove("cart_items", { id: item.id });
  return buildCartView(cartId);
}

export async function clearCart(cartId: string) {
  await db().remove("cart_items", { cart_id: cartId });
}

export async function currentCartId() {
  return readCartId();
}
