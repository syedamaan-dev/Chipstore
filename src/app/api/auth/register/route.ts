import { NextRequest } from "next/server";
import { z } from "zod";
import { emailSchema, passwordSchema } from "@/lib/validation";
import { signUp } from "@/server/auth/session";
import { AppError, ok, route } from "@/server/http";

const schema = z.object({
  full_name: z.string().trim().min(2, "Enter your full name").max(120),
  email: emailSchema,
  password: passwordSchema,
});

export const POST = route(async (req: NextRequest) => {
  const body = schema.parse(await req.json());
  const res = await signUp({ email: body.email, password: body.password, fullName: body.full_name });
  if (!res.ok) throw new AppError("signup_failed", res.error, 400);
  return ok({
    user: { id: res.user.id, email: res.user.email, full_name: res.user.full_name, role: res.user.role },
  });
});
