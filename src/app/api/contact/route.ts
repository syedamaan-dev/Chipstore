import { NextRequest } from "next/server";
import { contactSchema } from "@/lib/validation";
import { db } from "@/server/db";
import { sendEmail } from "@/server/email";
import { ok, route } from "@/server/http";

export const POST = route(async (req: NextRequest) => {
  const body = contactSchema.parse(await req.json());
  const rec = await db().insert("support_requests", {
    name: body.name,
    email: body.email,
    subject: body.subject,
    message: body.message,
    status: "new",
  });
  await sendEmail("support_received", body.email, {
    subject: body.subject,
    reference: rec.id.slice(0, 8).toUpperCase(),
  });
  return ok({ id: rec.id });
});
