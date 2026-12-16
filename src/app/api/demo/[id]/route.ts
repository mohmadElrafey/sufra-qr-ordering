import type { NextRequest } from "next/server";
import { readPublished } from "@/server/content";
import { sendError, sendJson, sendStorageError, toSnapshot } from "@/server/http";
import { getStore } from "@/server/store";
import { demoIdSchema, viewSchema } from "@/shared/protocol";

const etag = (demo: number, content: number) => `"${demo}-${content}"`;

/** Polled by every open screen. Most answers are an empty 304 that costs one indexed lookup. */
export async function GET(request: NextRequest, { params }: RouteContext<"/api/demo/[id]">) {
  const now = Date.now();
  const id = demoIdSchema.safeParse((await params).id);
  if (!id.success) return sendError({ code: "demo_not_found" });
  const view = viewSchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!view.success) return sendError({ code: "bad_request" });

  try {
    const store = getStore();
    // A proxy may have weakened the tag to W/"12-3" while compressing.
    const known = request.headers.get("if-none-match")?.replace(/^W\//, "");
    if (known) {
      const versions = await store.readVersions(id.data, now);
      if (versions && known === etag(versions.demo, versions.content)) {
        return new Response(null, {
          status: 304,
          headers: { ETag: known, "Cache-Control": "private, no-store" },
        });
      }
    }
    const [demo, published] = await Promise.all([store.read(id.data, now), readPublished(store)]);
    if (!demo) return sendError({ code: "demo_not_found" });
    return sendJson(toSnapshot(demo, published, now, view.data), {
      ETag: etag(demo.version, published.version),
    });
  } catch (error) {
    return sendStorageError(error);
  }
}
