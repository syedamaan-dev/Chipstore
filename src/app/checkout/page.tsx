"use client";

import * as React from "react";
import Link from "next/link";
import { PROVINCES } from "@/lib/validation";
import { formatCAD } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FieldError, Input, Label, Select } from "@/components/ui/input";
import { useCart } from "@/components/cart/cart-context";

interface ShippingRateDTO {
  id: string;
  provider: string;
  name: string;
  carrier: string | null;
  amount_cents: number;
  estimated_days: string | null;
  is_demo: boolean;
}

interface QuoteDTO {
  rates: ShippingRateDTO[];
  selected_rate: ShippingRateDTO | null;
  subtotal_cents: number;
  shipping_cents: number | null;
  tax: {
    lines: { label: string; rate: number; amount_cents: number; is_demo: boolean }[];
    total_cents: number;
    configured: boolean;
    uses_demo_rates: boolean;
  } | null;
  total_cents: number | null;
  blockers: string[];
  notices: string[];
}

interface PaymentMethodDTO {
  id: "stripe";
  label: string;
  description: string;
  enabled: boolean;
  reason: string | null;
}

export default function CheckoutPage() {
  const { cart } = useCart();
  const [email, setEmail] = React.useState("");
  const [customerName, setCustomerName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [line1, setLine1] = React.useState("");
  const [line2, setLine2] = React.useState("");
  const [city, setCity] = React.useState("");
  const [province, setProvince] = React.useState("ON");
  const [postalCode, setPostalCode] = React.useState("");
  const [shippingMethodId, setShippingMethodId] = React.useState("");
  const [idempotencyKey] = React.useState(() =>
    typeof crypto !== "undefined" ? crypto.randomUUID() : `ck-${Date.now()}-${Math.random()}`,
  );

  const [quote, setQuote] = React.useState<QuoteDTO | null>(null);
  const [methods, setMethods] = React.useState<PaymentMethodDTO[]>([]);
  const [quoting, setQuoting] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [fields, setFields] = React.useState<Record<string, string>>({});

  React.useEffect(() => {
    fetch("/api/checkout", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        if (j?.ok) {
          setQuote(j.data.quote);
          setMethods(j.data.payment_methods);
        }
      })
      .catch(() => {});
  }, []);

  async function refreshQuote(nextRateId?: string) {
    setQuoting(true);
    setError(null);
    setFields({});
    try {
      const res = await fetch("/api/checkout", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          address: {
            full_name: customerName || "Customer",
            line1,
            line2: line2 || null,
            city,
            province,
            postal_code: postalCode,
            country: "CA",
            phone: phone || undefined,
          },
          shipping_method_id: nextRateId ?? (shippingMethodId || null),
        }),
      });
      const json = await res.json();
      if (!json?.ok) {
        setError(json?.error?.message ?? "Please check your Canadian shipping address.");
        if (json?.error?.fields) setFields(json.error.fields);
        return;
      }
      setQuote(json.data.quote);
      setMethods(json.data.payment_methods);
      if (!nextRateId && !shippingMethodId && json.data.quote.rates?.[0]) {
        setShippingMethodId(json.data.quote.rates[0].id);
      }
    } finally {
      setQuoting(false);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFields({});
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          customer_name: customerName,
          phone: phone || undefined,
          address: {
            full_name: customerName,
            line1,
            line2: line2 || null,
            city,
            province,
            postal_code: postalCode,
            country: "CA",
            phone: phone || undefined,
          },
          shipping_method_id: shippingMethodId,
          payment_provider: "stripe",
          idempotency_key: idempotencyKey,
        }),
      });
      const json = await res.json();
      if (!json?.ok) {
        setError(json?.error?.message ?? "Checkout could not be completed.");
        if (json?.error?.fields) setFields(json.error.fields);
        return;
      }
      const target = json.data.payment?.url;
      if (target) {
        window.location.href = target;
      }
    } finally {
      setSubmitting(false);
    }
  }

  const stripeMethod = methods.find((m) => m.id === "stripe");

  if (cart.lines.length === 0) {
    return (
      <div className="container-cs py-16 text-center">
        <h1 className="font-display text-3xl font-bold text-navy">Checkout</h1>
        <p className="mt-2 text-sm text-slate">Your cart is empty. Add items before checking out.</p>
        <Link href="/shop" className="mt-6 inline-block">
          <Button variant="primary">Go to Shop</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="container-cs py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-steel pb-5">
        <div>
          <p className="eyebrow">Secure Checkout — CAD</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-navy">Shipping & Payment</h1>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone="signal">Stripe Only</Badge>
          <Badge tone="neutral">Shippo Rates</Badge>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-[var(--radius-md)] border border-danger/30 bg-danger-50 p-4 text-sm font-medium text-danger">
          {error}
        </div>
      )}

      <form onSubmit={onSubmit} className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          {/* Contact */}
          <section className="rounded-[var(--radius-lg)] border border-steel bg-white p-6">
            <h2 className="font-display text-lg font-bold text-navy">1. Contact Information</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="full_name">Full name</Label>
                <Input id="full_name" required value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Alex Martin" />
                <FieldError message={fields.customer_name || fields["address.full_name"]} />
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="alex@example.ca" />
                <FieldError message={fields.email} />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="phone">Phone (optional)</Label>
                <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(416) 555-0199" />
                <FieldError message={fields.phone} />
              </div>
            </div>
          </section>

          {/* Canadian Address */}
          <section className="rounded-[var(--radius-lg)] border border-steel bg-white p-6">
            <h2 className="font-display text-lg font-bold text-navy">2. Canadian Shipping Address</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="line1">Street address</Label>
                <Input id="line1" required value={line1} onChange={(e) => setLine1(e.target.value)} placeholder="123 King St W" />
                <FieldError message={fields["address.line1"]} />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="line2">Apartment, suite, etc. (optional)</Label>
                <Input id="line2" value={line2} onChange={(e) => setLine2(e.target.value)} placeholder="Suite 400" />
              </div>
              <div>
                <Label htmlFor="city">City</Label>
                <Input id="city" required value={city} onChange={(e) => setCity(e.target.value)} placeholder="Toronto" />
                <FieldError message={fields["address.city"]} />
              </div>
              <div>
                <Label htmlFor="province">Province / Territory</Label>
                <Select id="province" value={province} onChange={(e) => setProvince(e.target.value)}>
                  {PROVINCES.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.name} ({p.code})
                    </option>
                  ))}
                </Select>
                <FieldError message={fields["address.province"]} />
              </div>
              <div>
                <Label htmlFor="postal_code">Postal Code</Label>
                <Input
                  id="postal_code"
                  required
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value.toUpperCase())}
                  placeholder="M5H 1A1"
                />
                <FieldError message={fields["address.postal_code"]} />
              </div>
              <div className="flex items-end">
                <Button type="button" variant="outline" className="w-full" disabled={quoting} onClick={() => refreshQuote()}>
                  {quoting ? "Calculating..." : "Calculate Shipping & Tax"}
                </Button>
              </div>
            </div>
          </section>

          {/* Shipping rates */}
          <section className="rounded-[var(--radius-lg)] border border-steel bg-white p-6">
            <h2 className="font-display text-lg font-bold text-navy">3. Shipping Method</h2>
            {!quote?.rates?.length ? (
              <p className="mt-3 text-sm text-slate">
                Enter your Canadian shipping address and click <strong>Calculate Shipping &amp; Tax</strong> to retrieve available rates.
              </p>
            ) : (
              <div className="mt-4 space-y-2.5">
                {quote.rates.map((rate) => (
                  <label
                    key={rate.id}
                    className={`flex cursor-pointer items-center justify-between rounded-[var(--radius-md)] border p-4 transition-colors ${
                      shippingMethodId === rate.id ? "border-signal bg-signal-50" : "border-steel bg-white hover:border-signal/50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="shipping_method"
                        value={rate.id}
                        checked={shippingMethodId === rate.id}
                        onChange={() => {
                          setShippingMethodId(rate.id);
                          refreshQuote(rate.id);
                        }}
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-navy">{rate.name}</span>
                          {rate.is_demo && <Badge tone="orange">Demo Rate</Badge>}
                        </div>
                        {rate.estimated_days && <p className="text-xs text-slate">{rate.estimated_days}</p>}
                      </div>
                    </div>
                    <span className="font-display font-semibold text-navy">{formatCAD(rate.amount_cents)}</span>
                  </label>
                ))}
              </div>
            )}
          </section>

          {/* Payment */}
          <section className="rounded-[var(--radius-lg)] border border-steel bg-white p-6">
            <h2 className="font-display text-lg font-bold text-navy">4. Payment — Stripe Checkout</h2>
            <p className="mt-1 text-sm text-slate">
              You will be redirected to Stripe&apos;s hosted payment page to pay securely in CAD.
            </p>
            {stripeMethod && !stripeMethod.enabled && (
              <div className="mt-4 rounded-[var(--radius-md)] border border-warning-700/20 bg-warning-50 p-3 text-xs text-warning-700">
                <strong>Stripe not configured:</strong> {stripeMethod.reason}
              </div>
            )}
          </section>
        </div>

        {/* Summary */}
        <aside className="h-fit rounded-[var(--radius-lg)] border border-steel bg-cloud p-6">
          <h2 className="font-display text-lg font-bold text-navy">Order Summary</h2>
          <ul className="mt-4 divide-y divide-steel text-sm">
            {cart.lines.map((l) => (
              <li key={l.id} className="flex justify-between gap-3 py-2.5">
                <span className="text-ink">
                  {l.product_name} × {l.quantity}
                  <span className="block text-xs text-slate">{l.variant_name}</span>
                </span>
                <span className="font-medium text-navy">{formatCAD(l.line_total_cents)}</span>
              </li>
            ))}
          </ul>

          <div className="mt-4 space-y-2 border-t border-steel pt-4 text-sm">
            <div className="flex justify-between">
              <span className="text-slate">Subtotal</span>
              <span className="font-medium text-navy">{formatCAD(cart.subtotal_cents)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate">Shipping</span>
              <span className="font-medium text-navy">
                {quote?.shipping_cents != null ? formatCAD(quote.shipping_cents) : "—"}
              </span>
            </div>
            {quote?.tax?.lines.map((t) => (
              <div key={t.label} className="flex justify-between">
                <span className="text-slate">{t.label}</span>
                <span className="font-medium text-navy">{formatCAD(t.amount_cents)}</span>
              </div>
            ))}
            <div className="flex justify-between border-t border-steel pt-3 text-base font-bold text-navy">
              <span>Total (CAD)</span>
              <span className="font-display">
                {quote?.total_cents != null ? formatCAD(quote.total_cents) : "Calculate shipping"}
              </span>
            </div>
          </div>

          {quote?.notices?.length ? (
            <div className="mt-4 space-y-1.5 text-xs text-warning-700">
              {quote.notices.map((n, idx) => (
                <p key={idx} className="rounded bg-warning-50 p-2">{n}</p>
              ))}
            </div>
          ) : null}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="mt-6 w-full"
            disabled={submitting || !stripeMethod?.enabled || !shippingMethodId || quote?.total_cents == null}
          >
            {submitting ? "Redirecting to Stripe..." : "Pay with Stripe"}
          </Button>
          {!stripeMethod?.enabled && (
            <p className="mt-2 text-center text-xs text-slate">
              Set <code>STRIPE_SECRET_KEY</code> in <code>.env.local</code> to enable checkout.
            </p>
          )}
        </aside>
      </form>
    </div>
  );
}
