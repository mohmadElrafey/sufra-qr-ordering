import "server-only";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { AdminError, AdminErrorBody, SavedContent } from "@/shared/admin-protocol";
import {
  createToken,
  readAdminConfig,
  SESSION_MS,
  tokenIsValid,
  type AdminConfig,
} from "./admin-session";
import { NO_STORE } from "./http";
import { isSameOrigin } from "./same-origin";

const COOKIE = "sufra_admin";
const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "strict",
  secure: process.env.NODE_ENV === "production",
  path: "/",
} as const;

const STATUS_CODES: Record<Exclude<AdminError, "offline">, number> = {
  not_configured: 503,
  signed_out: 401,
  wrong_password: 401,
  too_many_attempts: 429,
  foreign_origin: 403,
  invalid: 400,
  conflict: 409,
  storage_unavailable: 503,
};

export function refuse(error: keyof typeof STATUS_CODES, current?: SavedContent) {
  return NextResponse.json<AdminErrorBody>(
    { error, current },
    { status: STATUS_CODES[error], headers: NO_STORE },
  );
}

export type Access = "not_configured" | "signed_out" | "signed_in";

export async function adminAccess(): Promise<Access> {
  const config = readAdminConfig();
  if (!config) return "not_configured";
  const token = (await cookies()).get(COOKIE)?.value;
  return tokenIsValid(config, token, Date.now()) ? "signed_in" : "signed_out";
}

/** Every write starts here: why this request may not change anything, or null if it may. */
export async function refusalFor(request: Request) {
  if (!isSameOrigin(request.headers)) return refuse("foreign_origin");
  const access = await adminAccess();
  return access === "signed_in" ? null : refuse(access);
}

export async function startSession(config: AdminConfig): Promise<void> {
  const token = createToken(config, Date.now());
  (await cookies()).set(COOKIE, token, { ...COOKIE_OPTIONS, maxAge: SESSION_MS / 1000 });
}

export async function endSession(): Promise<void> {
  (await cookies()).set(COOKIE, "", { ...COOKIE_OPTIONS, maxAge: 0 });
}
