import { createHmac, timingSafeEqual } from "node:crypto";

/** The dashboard's sign-in: one password and a signed cookie. Nothing here has a default value. */

export type AdminConfig = { password: string; secret: string };

const PASSWORD_LENGTH = 12;
const SECRET_LENGTH = 32;
export const SESSION_MS = 7 * 24 * 60 * 60 * 1000;

/** Null unless both values are set and long enough. The dashboard is then closed. */
export function readAdminConfig(
  env: Readonly<Record<string, string | undefined>> = process.env,
): AdminConfig | null {
  const password = env.ADMIN_PASSWORD ?? "";
  const secret = env.SESSION_SECRET ?? "";
  if (password.length < PASSWORD_LENGTH || secret.length < SECRET_LENGTH) return null;
  return { password, secret };
}

const hmac = (key: string | Buffer, message: string) =>
  createHmac("sha256", key).update(message).digest();

/** Depends on both values, so changing either one ends every session. */
const sessionKey = ({ password, secret }: AdminConfig) => hmac(secret, `sufra-admin:${password}`);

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

/** Browsers send `Origin` with every write, so a write without it did not come from our page. */
export function isSameOrigin(headers: Headers): boolean {
  const origin = headers.get("origin");
  const host = headers.get("host");
  if (!origin || !host || !URL.canParse(origin)) return false;
  return new URL(origin).host === host;
}
