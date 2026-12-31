import "server-only";

/** Centralised, typed view of environment configuration. Server-only. */
export const config = {
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  sessionSecret: process.env.SESSION_SECRET || "dev-only-insecure-session-secret-change-me",
  supabase: {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  },
  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY,
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
  },
  shippo: {
    apiToken: process.env.SHIPPO_API_TOKEN,
    webhookSecret: process.env.SHIPPO_WEBHOOK_SECRET,
    origin: process.env.SHIPPO_ORIGIN_ADDRESS_JSON,
  },
  email: {
    resendKey: process.env.RESEND_API_KEY,
    from: process.env.EMAIL_FROM || "CHIPSTORE <no-reply@example.com>",
  },
  isProduction: process.env.NODE_ENV === "production",
};

export const integrations = {
  supabase: Boolean(config.supabase.url && config.supabase.serviceRoleKey && config.supabase.anonKey),
  stripe: Boolean(config.stripe.secretKey),
  stripeWebhook: Boolean(config.stripe.secretKey && config.stripe.webhookSecret),
  shippo: Boolean(config.shippo.apiToken && config.shippo.origin),
  email: Boolean(config.email.resendKey),
};

export type IntegrationStatus = typeof integrations;
