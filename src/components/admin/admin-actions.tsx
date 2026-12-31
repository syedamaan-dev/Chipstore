"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";

export function QuickBookingStatus({ bookingId, currentStatus }: { bookingId: string; currentStatus: string }) {
  const router = useRouter();
  const [status, setStatus] = React.useState(currentStatus);
  const [saving, setSaving] = React.useState(false);

  async function save(next: string) {
    setStatus(next);
    setSaving(true);
    try {
      await fetch(`/api/admin/bookings/${encodeURIComponent(bookingId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Select value={status} disabled={saving} onChange={(e) => save(e.target.value)} className="h-9 w-36 text-xs">
      {["requested", "confirmed", "in_progress", "completed", "cancelled"].map((s) => (
        <option key={s} value={s}>{s}</option>
      ))}
    </Select>
  );
}

export function QuickOrderTracking({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [tracking, setTracking] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!tracking.trim()) return;
    setSaving(true);
    try {
      await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tracking_number: tracking.trim(), fulfillment_status: "shipped" }),
      });
      setTracking("");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex items-center gap-1.5">
      <Input
        value={tracking}
        onChange={(e) => setTracking(e.target.value)}
        placeholder="Tracking #"
        className="h-8 w-32 text-xs"
      />
      <Button type="submit" size="sm" variant="outline" className="h-8 px-2.5 text-xs" disabled={saving}>
        Save
      </Button>
    </form>
  );
}
