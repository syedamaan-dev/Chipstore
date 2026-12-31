import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { config } from "@/server/config";
import { db } from "@/server/db";
import { mapShippoStatus } from "@/server/shipping/shippo";

function verifySecret(header: string | null) {
  if (!config.shippo.webhookSecret || !header) return false;
  const a = Buffer.from(header);
  const b = Buffer.from(config.shippo.webhookSecret);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: NextRequest) {
  if (config.shippo.webhookSecret && !verifySecret(req.headers.get("x-shippo-signature"))) {
    return NextResponse.json({ ok: false, error: "Invalid signature" }, { status: 401 });
  }
  const body = (await req.json()) as {
    event?: string;
    data?: {
      tracking_number?: string;
      tracking_status?: { status?: string; status_details?: string; status_date?: string; location?: { city?: string; state?: string } };
    };
  };
  const trackingNumber = body?.data?.tracking_number;
  const statusRaw = body?.data?.tracking_status?.status;
  if (!trackingNumber || !statusRaw) {
    return NextResponse.json({ ok: true, ignored: true });
  }
  const shipment = await db().first("shipments", { tracking_number: trackingNumber });
  if (!shipment) {
    return NextResponse.json({ ok: true, ignored: true });
  }
  const nextStatus = mapShippoStatus(statusRaw);
  await db().update("shipments", { id: shipment.id }, { status: nextStatus });
  const loc = body.data?.tracking_status?.location;
  await db().insert("shipment_events", {
    shipment_id: shipment.id,
    status: nextStatus,
    description: body.data?.tracking_status?.status_details ?? null,
    location: loc ? [loc.city, loc.state].filter(Boolean).join(", ") || null : null,
    occurred_at: body.data?.tracking_status?.status_date ?? new Date().toISOString(),
    source: "provider",
  });
  return NextResponse.json({ ok: true });
}
