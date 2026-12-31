import { z } from "zod";

/** Canadian provinces and territories (ISO 3166-2:CA). */
export const PROVINCES = [
  { code: "AB", name: "Alberta" },
  { code: "BC", name: "British Columbia" },
  { code: "MB", name: "Manitoba" },
  { code: "NB", name: "New Brunswick" },
  { code: "NL", name: "Newfoundland and Labrador" },
  { code: "NS", name: "Nova Scotia" },
  { code: "NT", name: "Northwest Territories" },
  { code: "NU", name: "Nunavut" },
  { code: "ON", name: "Ontario" },
  { code: "PE", name: "Prince Edward Island" },
  { code: "QC", name: "Quebec" },
  { code: "SK", name: "Saskatchewan" },
  { code: "YT", name: "Yukon" },
] as const;

export const PROVINCE_CODES = PROVINCES.map((p) => p.code) as [string, ...string[]];

/** First letter of a Canadian postal code by province (Canada Post FSA ranges). */
const POSTAL_PREFIX: Record<string, string> = {
  AB: "T", BC: "V", MB: "R", NB: "E", NL: "A", NS: "B", NT: "X", NU: "X", ON: "KLMNP", PE: "C", QC: "GHJ", SK: "S", YT: "Y",
};

const POSTAL_RE = /^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z] ?\d[ABCEGHJ-NPRSTV-Z]\d$/i;

/** Normalises "m5v2t6" -> "M5V 2T6". Returns null if invalid. */
export function normalisePostalCode(input: string): string | null {
  const compact = input.replace(/\s+/g, "").toUpperCase();
  if (!POSTAL_RE.test(compact)) return null;
  return `${compact.slice(0, 3)} ${compact.slice(3)}`;
}

export function postalMatchesProvince(postal: string, province: string): boolean {
  const allowed = POSTAL_PREFIX[province];
  return !allowed || allowed.includes(postal.charAt(0).toUpperCase());
}

const phone = z
  .string()
  .trim()
  .max(30)
  .regex(/^[+()\d\s.-]{7,30}$/, "Enter a valid phone number")
  .optional()
  .or(z.literal("").transform(() => undefined));

export const addressSchema = z
  .object({
    full_name: z.string().trim().min(2, "Enter the recipient's name").max(120),
    line1: z.string().trim().min(3, "Enter a street address").max(200),
    line2: z.string().trim().max(120).optional().nullable(),
    city: z.string().trim().min(2, "Enter a city").max(100),
    province: z.enum(PROVINCE_CODES, { message: "Select a province or territory" }),
    postal_code: z.string().trim().min(1, "Enter a postal code"),
    country: z.literal("CA").default("CA"),
    phone,
  })
  .transform((a, ctx) => {
    const pc = normalisePostalCode(a.postal_code);
    if (!pc) {
      ctx.addIssue({ code: "custom", path: ["postal_code"], message: "Enter a valid Canadian postal code (e.g. M5V 2T6)" });
      return z.NEVER;
    }
    if (!postalMatchesProvince(pc, a.province)) {
      ctx.addIssue({ code: "custom", path: ["postal_code"], message: "Postal code does not match the selected province" });
      return z.NEVER;
    }
    return { ...a, postal_code: pc, line2: a.line2 || null, phone: a.phone ?? null };
  });

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address").max(200);

export const passwordSchema = z
  .string()
  .min(10, "Use at least 10 characters")
  .max(128)
  .regex(/[A-Za-z]/, "Include at least one letter")
  .regex(/\d/, "Include at least one number");

export const checkoutSchema = z.object({
  email: emailSchema,
  customer_name: z.string().trim().min(2, "Enter your full name").max(120),
  phone,
  address: addressSchema,
  shipping_method_id: z.string().min(1, "Select a shipping option"),
  payment_provider: z.literal("stripe", { message: "Select Stripe card payment" }).default("stripe"),
  idempotency_key: z.string().min(8).max(100),
});

export const bookingSchema = z
  .object({
    service_id: z.string().min(1, "Select a service"),
    brand_id: z.string().optional().nullable(),
    model_id: z.string().optional().nullable(),
    device_other: z.string().trim().max(120).optional().nullable(),
    issue_description: z.string().trim().min(10, "Please describe the issue (at least 10 characters)").max(2000),
    mode: z.enum(["appointment", "enquiry"]),
    slot_id: z.string().optional().nullable(),
    customer_name: z.string().trim().min(2, "Enter your name").max(120),
    email: emailSchema,
    phone,
    preferred_contact: z.enum(["email", "phone"]).default("email"),
    consent: z.literal(true, { message: "Please confirm you agree to be contacted about this request" }),
  })
  .superRefine((b, ctx) => {
    if (!b.model_id && !b.device_other) ctx.addIssue({ code: "custom", path: ["model_id"], message: "Select your device model or describe it" });
    if (b.mode === "appointment" && !b.slot_id) ctx.addIssue({ code: "custom", path: ["slot_id"], message: "Select an appointment time" });
    if (b.preferred_contact === "phone" && !b.phone) ctx.addIssue({ code: "custom", path: ["phone"], message: "Enter a phone number to be contacted by phone" });
  });

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(120),
  email: emailSchema,
  subject: z.string().trim().min(3, "Enter a subject").max(160),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(4000),
});

export type FieldErrors = Record<string, string>;

export function flattenErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
