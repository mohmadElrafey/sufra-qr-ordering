import "server-only";
import type { Locale } from "@/domain/text";
import { seedRestaurant } from "@/domain/seed";
import { demoIdSchema, type Snapshot } from "@/shared/protocol";
import { toSnapshot } from "./http";
import { rememberedDemoId } from "./session";
import { getStore } from "./store";

/**
 * A returning visitor gets their stored restaurant. Anyone else gets a seeded one that exists only
 * in this response; the browser then asks for a stored copy. The first paint is therefore never
 * empty, and crawlers or link previews never create demos.
 */
export async function loadHome(locale: Locale): Promise<{ id: string | null; snapshot: Snapshot }> {
  const now = Date.now();
  const id = await rememberedDemoId();
  if (id) {
    try {
      const demo = await getStore().read(id, now);
      if (demo) return { id, snapshot: toSnapshot(demo, now) };
    } catch (error) {
      // The browser's own request will fail too and explain the problem on the page.
      console.error(error);
    }
  }
  return { id: null, snapshot: { version: 0, now, state: seedRestaurant(now, locale) } };
}

/** Null when the link is malformed, expired or unknown. */
export async function loadDemo(
  rawId: string,
  table?: number,
): Promise<{ id: string; snapshot: Snapshot } | null> {
  const id = demoIdSchema.safeParse(rawId);
  if (!id.success) return null;
  const now = Date.now();
  const demo = await getStore().read(id.data, now);
  return demo && { id: id.data, snapshot: toSnapshot(demo, now, table) };
}
