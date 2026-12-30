import "server-only";
import { cookies } from "next/headers";
import {
  createToken,
  readDemoConfig,
  readKitchenConfig,
  SESSION_MS,
  tokenIsValid,
} from "./admin-session";
import type { Access } from "./admin";
import type { AdminConfig } from "./admin-session";

const COOKIE = "sufra_staff";
const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "strict",
  secure: process.env.NODE_ENV === "production",
  path: "/",
} as const;
/**
 * A demo session is open to anyone, so there is nothing for a strict cookie to protect, and the
 * link to it is followed from other sites: a strict cookie would not reach the kitchen that way.
 */
const DEMO_COOKIE_OPTIONS = { ...COOKIE_OPTIONS, sameSite: "lax" } as const;

/**
 * Whether this browser may see every order and work the kitchen: with a session from the staff's
 * password, or, on a server that runs the public demo, with one from the demo link.
 */
export async function staffAccess(): Promise<Access> {
  const configs = [readKitchenConfig(), readDemoConfig()].filter((config) => config !== null);
  if (configs.length === 0) return "not_configured";
  const token = (await cookies()).get(COOKIE)?.value;
  const now = Date.now();
  return configs.some((config) => tokenIsValid(config, token, now)) ? "signed_in" : "signed_out";
}

export const isStaff = async (): Promise<boolean> => (await staffAccess()) === "signed_in";

export async function startStaffSession(config: AdminConfig): Promise<void> {
  const token = createToken(config, Date.now());
  const options = config.scope === "demo" ? DEMO_COOKIE_OPTIONS : COOKIE_OPTIONS;
  (await cookies()).set(COOKIE, token, { ...options, maxAge: SESSION_MS / 1000 });
}

/** False on a server that does not run the public demo: then nothing was started. */
export async function startDemoSession(): Promise<boolean> {
  const config = readDemoConfig();
  if (config) await startStaffSession(config);
  return config !== null;
}

export async function endStaffSession(): Promise<void> {
  (await cookies()).set(COOKIE, "", { ...COOKIE_OPTIONS, maxAge: 0 });
}
