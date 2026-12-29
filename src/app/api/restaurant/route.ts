import type { NextRequest } from "next/server";
import { readPublished } from "@/server/content";
import { readHouse, readHouseVersions } from "@/server/house";
import { NO_STORE, sendError, sendJson, sendStorageError, toSnapshot } from "@/server/http";
import { getStore } from "@/server/store";
import { viewerFor } from "@/server/viewer";
import { viewSchema } from "@/shared/protocol";

const etag = (restaurant: number, content: number) => `"${restaurant}-${content}"`;

/** Polled by every open screen. Most answers are an empty 304 that costs one indexed lookup. */
export async function GET(request: NextRequest) {
  const now = Date.now();
  const view = viewSchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!view.success) return sendError({ code: "bad_request" });
  const viewer = await viewerFor(view.data.side);
  if (!viewer) return sendError({ code: "signed_out" });

  try {
    const store = getStore();
    // A proxy may have weakened the tag to W/"12-3" while compressing.
    const known = request.headers.get("if-none-match")?.replace(/^W\//, "");
    if (known) {
      const versions = await readHouseVersions(store, now);
      if (versions && known === etag(versions.demo, versions.content)) {
        return new Response(null, { status: 304, headers: { ETag: known, ...NO_STORE } });
      }
    }
    const [house, published] = await Promise.all([readHouse(store, now), readPublished(store)]);
    return sendJson(toSnapshot(house, published, now, viewer, view.data.content), {
      ETag: etag(house.version, published.version),
    });
  } catch (error) {
    return sendStorageError(error);
  }
}
