import type { NextRequest } from "next/server";
import { sendError, sendJson, sendStorageError, toSnapshot } from "@/server/http";
import { getStore } from "@/server/store";
import { demoIdSchema, tableParamSchema } from "@/shared/protocol";

const etag = (version: number) => `"${version}"`;

/** Polled by every open screen. Most answers are an empty 304 that costs one indexed lookup. */
export async function GET(request: NextRequest, { params }: RouteContext<"/api/demo/[id]">) {
  const now = Date.now();
  const id = demoIdSchema.safeParse((await params).id);
  if (!id.success) return sendError({ code: "demo_not_found" });
  const table = tableParamSchema
    .optional()
    .safeParse(request.nextUrl.searchParams.get("table") ?? undefined);
  if (!table.success) return sendError({ code: "bad_request" });

  try {
    const store = getStore();
    // A proxy may have weakened the tag to W/"12" while compressing.
    const known = request.headers.get("if-none-match")?.replace(/^W\//, "");
    if (known) {
      const version = await store.readVersion(id.data, now);
      if (version !== null && known === etag(version)) {
        return new Response(null, {
          status: 304,
          headers: { ETag: known, "Cache-Control": "private, no-store" },
        });
      }
    }
    const demo = await store.read(id.data, now);
    if (!demo) return sendError({ code: "demo_not_found" });
    return sendJson(toSnapshot(demo, now, table.data), { ETag: etag(demo.version) });
  } catch (error) {
    return sendStorageError(error);
  }
}
