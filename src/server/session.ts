import "server-only";
import { cookies, headers } from "next/headers";
import type { Locale } from "@/domain/text";
import { LOCALE_COOKIE, pickLocale } from "@/i18n/locale";
import { GUEST_COOKIE, GUEST_HEADER } from "@/shared/guest";
import { guestIdSchema } from "@/shared/protocol";

export async function requestLocale(): Promise<Locale> {
  const [jar, head] = await Promise.all([cookies(), headers()]);
  return pickLocale(jar.get(LOCALE_COOKIE)?.value, head.get("accept-language"));
}

const asGuestId = (value: string | null | undefined): string | null => {
  const parsed = guestIdSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
};

/**
 * Who is asking, for a page. The proxy puts the id on the request, also on a first visit, when the
 * cookie is only on its way to the browser. It overwrites the header, so a visitor cannot send their own.
 */
export async function pageGuest(): Promise<string | null> {
  return asGuestId((await headers()).get(GUEST_HEADER));
}

/** Who is asking, for an API request: the proxy does not run there, so only the cookie counts. */
export async function requestGuest(): Promise<string | null> {
  return asGuestId((await cookies()).get(GUEST_COOKIE)?.value);
}
