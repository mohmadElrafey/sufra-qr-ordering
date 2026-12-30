import { createHmac, randomBytes } from "node:crypto";

/**
 * The name a guest goes by on the staff's screens. It is the same for all of one guest's orders
 * and calls, so the kitchen can still put a bill together, but it is not the guest's id: nobody
 * who reads it can become that guest. Without a secret each server process makes up its own key.
 */

type Env = Readonly<Record<string, string | undefined>>;

const fallbackKey = randomBytes(32);

const keyFrom = (env: Env): Buffer =>
  env.SESSION_SECRET
    ? createHmac("sha256", env.SESSION_SECRET).update("sufra-guest-alias").digest()
    : fallbackKey;

/** One call per answer: a guest with ten orders is hashed once. */
export function guestAliases(env: Env = process.env): (guest: string) => string {
  const key = keyFrom(env);
  const known = new Map<string, string>();
  return (guest) => {
    const alias =
      known.get(guest) ?? createHmac("sha256", key).update(guest).digest("hex").slice(0, 32);
    known.set(guest, alias);
    return alias;
  };
}
