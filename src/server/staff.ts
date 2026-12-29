import "server-only";
import { cookies } from "next/headers";
import { createToken, readKitchenConfig, SESSION_MS, tokenIsValid } from "./admin-session";
import type { Access } from "./admin";
import type { AdminConfig } from "./admin-session";

const COOKIE = "sufra_staff";
const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "strict",
  secure: process.env.NODE_ENV === "production",
  path: "/",
} as const;

/** Whether this browser may see every order and work the kitchen. */
export async function staffAccess(): Promise<Access> {
  const config = readKitchenConfig();
  if (!config) return "not_configured";
  const token = (await cookies()).get(COOKIE)?.value;
  return tokenIsValid(config, token, Date.now()) ? "signed_in" : "signed_out";
}

export const isStaff = async (): Promise<boolean> => (await staffAccess()) === "signed_in";

export async function startStaffSession(config: AdminConfig): Promise<void> {
  const token = createToken(config, Date.now());
  (await cookies()).set(COOKIE, token, { ...COOKIE_OPTIONS, maxAge: SESSION_MS / 1000 });
}

export async function endStaffSession(): Promise<void> {
  (await cookies()).set(COOKIE, "", { ...COOKIE_OPTIONS, maxAge: 0 });
}
