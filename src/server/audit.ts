import "server-only";
import { db } from "./db";
import type { Profile } from "./db/types";

/** Records a sensitive operation in audit_logs. Never throws. */
export async function audit(actor: Pick<Profile, "id" | "email"> | null, action: string, entity: string, entityId: string | null, details: unknown = {}) {
  try {
    await db().insert("audit_logs", {
      actor_id: actor?.id ?? null,
      actor_email: actor?.email ?? null,
      action,
      entity,
      entity_id: entityId,
      details,
    });
  } catch (e) {
    console.error("[audit] failed to record", action, e);
  }
}
