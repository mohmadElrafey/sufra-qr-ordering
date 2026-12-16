import "server-only";
import { cookies, headers } from "next/headers";
import { LIMITS } from "@/domain/limits";
import type { Locale } from "@/domain/text";
import { LOCALE_COOKIE, pickLocale } from "@/i18n/locale";
import { demoIdSchema } from "@/shared/protocol";

const DEMO_COOKIE = "sufra_demo";

export async function requestLocale(): Promise<Locale> {
  const [jar, head] = await Promise.all([cookies(), headers()]);
  return pickLocale(jar.get(LOCALE_COOKIE)?.value, head.get("accept-language"));
}

/** The demo this browser was given before, if any. */
export async function rememberedDemoId(): Promise<string | null> {
  const parsed = demoIdSchema.safeParse((await cookies()).get(DEMO_COOKIE)?.value);
  return parsed.success ? parsed.data : null;
}

export async function rememberDemoId(id: string): Promise<void> {
  (await cookies()).set(DEMO_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: LIMITS.demoLifetimeMs / 1000,
    path: "/",
  });
}
