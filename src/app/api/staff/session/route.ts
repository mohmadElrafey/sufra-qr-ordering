import { refuse } from "@/server/admin";
import { readKitchenConfig } from "@/server/admin-session";
import { readJson, sendJson, visitorKey } from "@/server/http";
import { isSameOrigin } from "@/server/same-origin";
import { trySignIn } from "@/server/sign-in";
import { endStaffSession, startStaffSession } from "@/server/staff";
import { getStore } from "@/server/store";
import { signInSchema } from "@/shared/admin-protocol";

/** Signs the staff in to the kitchen and the owner's view. */
export async function POST(request: Request) {
  if (!isSameOrigin(request.headers)) return refuse("foreign_origin");
  const config = readKitchenConfig();
  if (!config) return refuse("not_configured");
  const body = signInSchema.safeParse(await readJson(request));
  if (!body.success) return refuse("invalid");

  try {
    const visitor = visitorKey("sign-in", request.headers);
    const { password } = body.data;
    const result = await trySignIn(getStore(), config, visitor, password, Date.now());
    if (result !== "ok") return refuse(result);
  } catch (error) {
    console.error(error);
    return refuse("storage_unavailable");
  }
  await startStaffSession(config);
  return sendJson({ ok: true });
}

/** Signs out. */
export async function DELETE(request: Request) {
  if (!isSameOrigin(request.headers)) return refuse("foreign_origin");
  await endStaffSession();
  return sendJson({ ok: true });
}
