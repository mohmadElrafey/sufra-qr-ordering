import { passwordMatches, type AdminConfig } from "./admin-session";
import type { Store } from "./store/types";

const WINDOW_MS = 10 * 60 * 1000;
const PER_VISITOR = 8;
/** Also limits many addresses working together. */
const IN_TOTAL = 60;

/**
 * Counts every attempt before looking at the password. A visitor over their own limit no longer
 * counts towards the total, so one address cannot lock the owner out.
 */
export async function trySignIn(
  store: Pick<Store, "countHit">,
  config: AdminConfig,
  visitor: string,
  password: string,
  now: number,
): Promise<"ok" | "wrong_password" | "too_many_attempts"> {
  if ((await store.countHit(visitor, WINDOW_MS, now)) > PER_VISITOR) return "too_many_attempts";
  if ((await store.countHit("sign-in:total", WINDOW_MS, now)) > IN_TOTAL) {
    return "too_many_attempts";
  }
  return passwordMatches(config, password) ? "ok" : "wrong_password";
}
