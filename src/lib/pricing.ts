/**
 * Pure pricing functions (no I/O) — unit tested in tests/unit/pricing.test.ts.
 * All amounts are integer cents (CAD).
 */
export interface RateInput {
  label: string;
  rate: number;
  is_demo: boolean;
}

export interface TaxComputation {
  lines: { label: string; rate: number; amount_cents: number; is_demo: boolean }[];
  total_cents: number;
  configured: boolean;
  uses_demo_rates: boolean;
}

/** Applies each configured component (GST/PST/HST/QST...) to the taxable base, rounding half-up per line. */
export function computeTax(taxableCents: number, rates: RateInput[]): TaxComputation {
  if (!rates.length) return { lines: [], total_cents: 0, configured: false, uses_demo_rates: false };
  const lines = rates.map((r) => ({ label: r.label, rate: r.rate, amount_cents: Math.round(taxableCents * r.rate), is_demo: r.is_demo }));
  return {
    lines,
    total_cents: lines.reduce((n, l) => n + l.amount_cents, 0),
    configured: true,
    uses_demo_rates: rates.some((r) => r.is_demo),
  };
}

export function lineTotal(unitCents: number, qty: number) {
  if (!Number.isInteger(unitCents) || !Number.isInteger(qty) || unitCents < 0 || qty < 0) throw new Error("Invalid line");
  return unitCents * qty;
}

export function orderTotal(subtotal: number, shipping: number, tax: number) {
  return subtotal + shipping + tax;
}

export function formatRate(rate: number) {
  return `${(rate * 100).toFixed(3).replace(/\.?0+$/, "")}%`;
}
