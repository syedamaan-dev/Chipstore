import { NextRequest } from "next/server";
import { z } from "zod";
import { emailSchema } from "@/lib/validation";
import { signIn } from "@/server/auth/session";
import { AppError, ok, route } from "@/server/http";

const schema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password"),
});

export const POST = route(async (req: NextRequest) => {
  const body = schema.parse(await req.json());
  const res = await signIn(body.email, body.password);
  if (!res.ok) throw new AppError("invalid_credentials", res.error, 401);
  return ok({
    user: { id: res.user.id, email: res.user.email, full_name: res.user.full_name, role: res.user.role },
  });
});
