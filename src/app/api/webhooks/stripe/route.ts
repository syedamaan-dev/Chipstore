import { NextRequest, NextResponse } from "next/server";
import { handleStripeWebhook } from "@/server/payments/stripe";

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const sig = req.headers.get("stripe-signature");
  try {
    const result = await handleStripeWebhook(rawBody, sig);
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    const status = typeof e === "object" && e && "status" in e ? Number((e as { status: number }).status) : 400;
    const message = e instanceof Error ? e.message : "Webhook verification failed";
    return NextResponse.json({ ok: false, error: message }, { status });
  }
}
