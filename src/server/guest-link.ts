import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";
import { LIMITS } from "@/domain/limits";
import { guestIdSchema } from "@/shared/protocol";
import { SECRET_LENGTH } from "./admin-session";

/**
 * A visitor's own link: whoever opens it becomes the same guest on another device. It is what the
 * QR code on the home page holds. The guest's id and the expiry travel encrypted and authenticated
 * (AES-256-GCM), so a link shows nothing to someone who sees it, cannot be made for another guest,
 * and is worth nothing once its day is over: without the key there is no id to take out of it.
 */

type Env = Readonly<Record<string, string | undefined>>;

const IV_BYTES = 12;
const TAG_BYTES = 16;
const GUEST_BYTES = 16;
const EXPIRY_BYTES = 6;
/** The whole token in base64url: iv, tag, then the encrypted guest id and expiry. */
const PATTERN = /^[\w-]{67}$/;

const keyFrom = (env: Env): Buffer | null => {
  const secret = env.SESSION_SECRET ?? "";
  if (secret.length < SECRET_LENGTH) return null;
  return createHmac("sha256", secret).update("sufra-guest-link").digest();
};

/** Null on a server without a secret: then the home page has no code. */
export function createGuestToken(
  guest: string,
  now: number,
  env: Env = process.env,
): string | null {
  const key = keyFrom(env);
  if (!key || !guestIdSchema.safeParse(guest).success) return null;
  const expiry = Buffer.alloc(EXPIRY_BYTES);
  expiry.writeUIntBE(now + LIMITS.dayMs, 0, EXPIRY_BYTES);

  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const sealed = Buffer.concat([
    cipher.update(Buffer.from(guest, "hex")),
    cipher.update(expiry),
    cipher.final(),
  ]);
  return Buffer.concat([iv, cipher.getAuthTag(), sealed]).toString("base64url");
}

/** The guest a link stands for, or null if it was not made here or its day is over. */
export function readGuestToken(token: string, now: number, env: Env = process.env): string | null {
  const key = keyFrom(env);
  if (!key || !PATTERN.test(token)) return null;
  const bytes = Buffer.from(token, "base64url");
  try {
    const decipher = createDecipheriv("aes-256-gcm", key, bytes.subarray(0, IV_BYTES));
    decipher.setAuthTag(bytes.subarray(IV_BYTES, IV_BYTES + TAG_BYTES));
    const opened = Buffer.concat([
      decipher.update(bytes.subarray(IV_BYTES + TAG_BYTES)),
      decipher.final(),
    ]);
    if (opened.length !== GUEST_BYTES + EXPIRY_BYTES) return null;
    const expiresAt = opened.readUIntBE(GUEST_BYTES, EXPIRY_BYTES);
    return expiresAt > now ? opened.subarray(0, GUEST_BYTES).toString("hex") : null;
  } catch {
    // Changed, cut short, or sealed with another key.
    return null;
  }
}
