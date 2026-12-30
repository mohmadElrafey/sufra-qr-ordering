import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Signing in with one password and a signed cookie, for the owner's dashboard and for the staff
 * screens. Nothing here has a default value.
 */

export type Scope = "admin" | "kitchen" | "demo";
export type AdminConfig = { password: string; secret: string; scope: Scope };

const PASSWORD_LENGTH = 12;
export const SECRET_LENGTH = 32;
export const SESSION_MS = 7 * 24 * 60 * 60 * 1000;

/** Null unless both values are set and long enough. The dashboard is then closed. */
export function readAdminConfig(
  env: Readonly<Record<string, string | undefined>> = process.env,
): AdminConfig | null {
  return readConfig(env.ADMIN_PASSWORD, env.SESSION_SECRET, "admin");
}

/**
 * The kitchen and the owner's view. Staff get their own password, so that they never hold the one
 * that changes the menu; until it is set, the owner's password opens these screens too.
 */
export function readKitchenConfig(
  env: Readonly<Record<string, string | undefined>> = process.env,
): AdminConfig | null {
  // A staff password that is set but too short closes the screens. Falling back then would open
  // them with the owner's password while the staff's own one silently did nothing.
  return readConfig(env.KITCHEN_PASSWORD || env.ADMIN_PASSWORD, env.SESSION_SECRET, "kitchen");
}

/**
 * The open door to the kitchen for a public demo: a session without a password, for anyone who
 * follows the demo link. It exists only while KITCHEN_DEMO is "1", so removing that ends every
 * such session at once, and it never opens the dashboard.
 */
export function readDemoConfig(
  env: Readonly<Record<string, string | undefined>> = process.env,
): AdminConfig | null {
  const secret = env.SESSION_SECRET ?? "";
  if (env.KITCHEN_DEMO !== "1" || secret.length < SECRET_LENGTH) return null;
  return { password: "", secret, scope: "demo" };
}

function readConfig(password = "", secret = "", scope: Scope): AdminConfig | null {
  if (password.length < PASSWORD_LENGTH || secret.length < SECRET_LENGTH) return null;
  return { password, secret, scope };
}

const hmac = (key: string | Buffer, message: string) =>
  createHmac("sha256", key).update(message).digest();

/** Depends on both values, so changing either one ends every session. A session of one scope is worthless in the other. */
const sessionKey = ({ password, secret, scope }: AdminConfig) =>
  hmac(secret, `sufra-${scope}:${password}`);

/** Compares digests of equal length, so the time taken says nothing about the password. */
export function passwordMatches(config: AdminConfig, attempt: string): boolean {
  const key = sessionKey(config);
  return timingSafeEqual(hmac(key, attempt), hmac(key, config.password));
}

/** `<expiry>.<signature of the expiry>` */
export function createToken(config: AdminConfig, now: number): string {
  const expiresAt = String(now + SESSION_MS);
  return `${expiresAt}.${hmac(sessionKey(config), `session:${expiresAt}`).toString("base64url")}`;
}

export function tokenIsValid(config: AdminConfig, token: string | undefined, now: number): boolean {
  const [, expiresAt, signature] = /^(\d{13,15})\.([\w-]{43})$/.exec(token ?? "") ?? [];
  if (!expiresAt || !signature) return false;
  const expected = hmac(sessionKey(config), `session:${expiresAt}`);
  const given = Buffer.from(signature, "base64url");
  return (
    given.length === expected.length && timingSafeEqual(given, expected) && Number(expiresAt) > now
  );
}
