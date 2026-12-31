import "server-only";
import { config, integrations } from "./config";
import { db } from "./db";

type Template =
  | "order_confirmation"
  | "payment_status"
  | "shipping_update"
  | "booking_received"
  | "booking_update"
  | "account_notice"
  | "support_received";

const SUBJECTS: Record<Template, (p: Record<string, unknown>) => string> = {
  order_confirmation: (p) => `CHIPSTORE order ${p.order_number} received`,
  payment_status: (p) => `Payment update for order ${p.order_number}`,
  shipping_update: (p) => `Shipping update for order ${p.order_number}`,
  booking_received: (p) => `We received your phone care request ${p.reference}`,
  booking_update: (p) => `Update on your phone care request ${p.reference}`,
  account_notice: () => `CHIPSTORE account notice`,
  support_received: () => `We received your message`,
};

function render(template: Template, p: Record<string, unknown>) {
  const rows = Object.entries(p)
    .filter(([, v]) => typeof v === "string" || typeof v === "number")
    .map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#4a5568">${k.replace(/_/g, " ")}</td><td style="padding:4px 0;color:#101828"><strong>${String(v).replace(/</g, "&lt;")}</strong></td></tr>`)
    .join("");
  return `<div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:auto"><div style="background:#083D91;color:#fff;padding:20px 24px;font-weight:700">CHIPSTORE — Your Tech. Our Priority.</div><div style="padding:24px;border:1px solid #DCE3EC"><h2 style="margin:0 0 12px;color:#071B3B">${SUBJECTS[template](p)}</h2><table>${rows}</table></div></div>`;
}

/**
 * Transactional email. Sends through Resend when RESEND_API_KEY is set;
 * otherwise the message is recorded in email_outbox with status "logged"
 * (visible to admins) and NOT delivered. Never throws into business flows.
 */
export async function sendEmail(template: Template, to: string, payload: Record<string, unknown>) {
  const subject = SUBJECTS[template](payload);
  let status: "sent" | "failed" | "logged" = "logged";
  let providerRef: string | null = null;
  let error: string | null = null;
  if (integrations.email) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${config.email.resendKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: config.email.from, to: [to], subject, html: render(template, payload) }),
        signal: AbortSignal.timeout(10000),
      });
      const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
      if (res.ok) {
        status = "sent";
        providerRef = body.id ?? null;
      } else {
        status = "failed";
        error = body.message ?? `HTTP ${res.status}`;
      }
    } catch (e) {
      status = "failed";
      error = (e as Error).message;
    }
  }
  try {
    await db().insert("email_outbox", { to_email: to, subject, template, payload, status, provider_ref: providerRef, error });
  } catch (e) {
    console.error("[email] outbox write failed", e);
  }
}
