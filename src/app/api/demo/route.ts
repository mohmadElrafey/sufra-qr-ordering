import { readPublished } from "@/server/content";
import { createDemo } from "@/server/demos";
import {
  readJson,
  sendError,
  sendJson,
  sendStorageError,
  toFullSnapshot,
  visitorKey,
} from "@/server/http";
import { isSameOrigin } from "@/server/same-origin";
import { rememberDemoId, rememberedDemoId, requestLocale } from "@/server/session";
import { getStore } from "@/server/store";
import type { CreatedBody } from "@/shared/protocol";

/** Gives the browser its demo back, or a new one if it has none or asks to start over. */
export async function POST(request: Request) {
  // Another site could otherwise replace its visitors' demos, or use them to push everyone's out.
  if (!isSameOrigin(request.headers)) return sendError({ code: "bad_request" });
  const now = Date.now();
  const body = await readJson(request);
  const startOver =
    typeof body === "object" && body !== null && "startOver" in body && body.startOver === true;

  try {
    const store = getStore();
    const knownId = startOver ? null : await rememberedDemoId();
    const known = knownId && (await store.read(knownId, now));
    if (knownId && known) {
      const snapshot = toFullSnapshot(known, await readPublished(store), now);
      return sendJson<CreatedBody>({ id: knownId, snapshot });
    }

    const created = await createDemo(
      store,
      visitorKey("create", request.headers),
      await requestLocale(),
      now,
    );
    if (!created) return sendError({ code: "too_many_demos" });
    await rememberDemoId(created.id);
    const snapshot = toFullSnapshot(created.demo, created.published, now);
    return sendJson<CreatedBody>({ id: created.id, snapshot });
  } catch (error) {
    return sendStorageError(error);
  }
}
