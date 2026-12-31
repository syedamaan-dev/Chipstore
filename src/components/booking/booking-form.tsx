"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label, Select, Textarea } from "@/components/ui/input";
import { formatDateTime } from "@/lib/utils";

interface Catalogue {
  services: { id: string; name: string; price_note: string | null }[];
  brands: { id: string; name: string }[];
  models: { id: string; brand_id: string; name: string }[];
  slots: { id: string; starts_at: string; ends_at: string; remaining: number; available: boolean }[];
}

export function BookingForm({ catalogue, defaultServiceId }: { catalogue: Catalogue; defaultServiceId?: string }) {
  const router = useRouter();
  const [brandId, setBrandId] = React.useState(catalogue.brands[0]?.id ?? "");
  const [modelId, setModelId] = React.useState("");
  const [deviceOther, setDeviceOther] = React.useState("");
  const [serviceId, setServiceId] = React.useState(defaultServiceId ?? catalogue.services[0]?.id ?? "");
  const [mode, setMode] = React.useState<"appointment" | "enquiry">("appointment");
  const [slotId, setSlotId] = React.useState("");
  const [issue, setIssue] = React.useState("");
  const [customerName, setCustomerName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [preferredContact, setPreferredContact] = React.useState<"email" | "phone">("email");
  const [consent, setConsent] = React.useState(false);

  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [fields, setFields] = React.useState<Record<string, string>>({});

  const modelsForBrand = catalogue.models.filter((m) => m.brand_id === brandId);
  const openSlots = catalogue.slots.filter((s) => s.available);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFields({});
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_id: serviceId,
          brand_id: brandId || null,
          model_id: modelId || null,
          device_other: deviceOther || null,
          issue_description: issue,
          mode,
          slot_id: mode === "appointment" ? slotId || null : null,
          customer_name: customerName,
          email,
          phone: phone || undefined,
          preferred_contact: preferredContact,
          consent,
        }),
      });
      const json = await res.json();
      if (!json?.ok) {
        setError(json?.error?.message ?? "Please review the highlighted fields.");
        if (json?.error?.fields) setFields(json.error.fields);
        return;
      }
      router.push(`/booking/confirmation/${json.data.id}?token=${encodeURIComponent(json.data.access_token)}`);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6 rounded-[var(--radius-lg)] border border-steel bg-white p-6 sm:p-8">
      {error && (
        <div className="rounded-[var(--radius-md)] border border-danger/30 bg-danger-50 p-3 text-sm text-danger">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="brand">Device Brand</Label>
          <Select id="brand" value={brandId} onChange={(e) => { setBrandId(e.target.value); setModelId(""); }}>
            <option value="">Select brand</option>
            {catalogue.brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </Select>
        </div>
        <div>
          <Label htmlFor="model">Device Model</Label>
          <Select id="model" value={modelId} onChange={(e) => setModelId(e.target.value)}>
            <option value="">Select model (or describe below)</option>
            {modelsForBrand.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </Select>
          <FieldError message={fields.model_id} />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="device_other">Other device model (optional)</Label>
          <Input id="device_other" value={deviceOther} onChange={(e) => setDeviceOther(e.target.value)} placeholder="e.g. Pixel 9 Pro XL" />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="service">Service Needed</Label>
          <Select id="service" required value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
            {catalogue.services.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </Select>
          <FieldError message={fields.service_id} />
        </div>
      </div>

      <div>
        <Label htmlFor="issue">Describe the issue</Label>
        <Textarea
          id="issue"
          required
          value={issue}
          onChange={(e) => setIssue(e.target.value)}
          placeholder="Tell us what happened, any symptoms, and when it started..."
        />
        <FieldError message={fields.issue_description} />
      </div>

      <div className="space-y-3">
        <Label>Request Type</Label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className={`flex cursor-pointer items-center gap-3 rounded-[var(--radius-md)] border p-3.5 text-sm font-medium ${mode === "appointment" ? "border-care bg-care-50 text-navy" : "border-steel"}`}>
            <input type="radio" checked={mode === "appointment"} onChange={() => setMode("appointment")} />
            Book an available slot
          </label>
          <label className={`flex cursor-pointer items-center gap-3 rounded-[var(--radius-md)] border p-3.5 text-sm font-medium ${mode === "enquiry" ? "border-signal bg-signal-50 text-navy" : "border-steel"}`}>
            <input type="radio" checked={mode === "enquiry"} onChange={() => setMode("enquiry")} />
            Submit general enquiry
          </label>
        </div>

        {mode === "appointment" && (
          <div className="pt-2">
            <Label htmlFor="slot">Available Appointment Slot</Label>
            {openSlots.length === 0 ? (
              <p className="rounded-[var(--radius-md)] bg-warning-50 p-3 text-xs text-warning-700">
                No open appointment slots are currently available. Please switch to <strong>Submit general enquiry</strong>.
              </p>
            ) : (
              <Select id="slot" value={slotId} onChange={(e) => setSlotId(e.target.value)}>
                <option value="">Choose a time slot</option>
                {openSlots.map((s) => (
                  <option key={s.id} value={s.id}>
                    {formatDateTime(s.starts_at)} ({s.remaining} left)
                  </option>
                ))}
              </Select>
            )}
            <FieldError message={fields.slot_id} />
          </div>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="cname">Full Name</Label>
          <Input id="cname" required value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
          <FieldError message={fields.customer_name} />
        </div>
        <div>
          <Label htmlFor="cemail">Email</Label>
          <Input id="cemail" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <FieldError message={fields.email} />
        </div>
        <div>
          <Label htmlFor="cphone">Phone</Label>
          <Input id="cphone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Optional unless phone contact preferred" />
          <FieldError message={fields.phone} />
        </div>
        <div>
          <Label htmlFor="pref">Preferred Contact</Label>
          <Select id="pref" value={preferredContact} onChange={(e) => setPreferredContact(e.target.value as "email" | "phone")}>
            <option value="email">Email</option>
            <option value="phone">Phone</option>
          </Select>
        </div>
      </div>

      <label className="flex items-start gap-2.5 text-sm text-slate">
        <input type="checkbox" className="mt-1" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>I agree to be contacted by CHIPSTORE regarding this Phone Care request.</span>
      </label>
      <FieldError message={fields.consent} />

      <Button type="submit" variant="care" size="lg" className="w-full" disabled={submitting}>
        {submitting ? "Submitting Request..." : mode === "appointment" ? "Confirm Appointment Request" : "Submit Enquiry"}
      </Button>
    </form>
  );
}
