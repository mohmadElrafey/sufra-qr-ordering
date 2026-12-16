import type { NextRequest } from "next/server";
import { executeCommand } from "@/server/demos";
import { readJson, sendError, sendJson, sendStorageError, toSnapshot } from "@/server/http";
import { getStore } from "@/server/store";
import { commandSchema, demoIdSchema, tableParamSchema } from "@/shared/protocol";

/** The single entry point for every change, from guests and kitchen alike. */
export async function POST(
  request: NextRequest,
  { params }: RouteContext<"/api/demo/[id]/commands">,
) {
  const now = Date.now();
  const id = demoIdSchema.safeParse((await params).id);
  if (!id.success) return sendError({ code: "demo_not_found" });
  const table = tableParamSchema
    .optional()
    .safeParse(request.nextUrl.searchParams.get("table") ?? undefined);
  const command = commandSchema.safeParse(await readJson(request));
  if (!command.success || !table.success) return sendError({ code: "bad_request" });

  try {
    const execution = await executeCommand(getStore(), id.data, command.data, now);
    switch (execution.result) {
      case "ok":
        return sendJson(toSnapshot(execution.demo, now, table.data));
      case "rejected":
        return sendError(execution.error, toSnapshot(execution.demo, now, table.data));
      case "missing":
        return sendError({ code: "demo_not_found" });
      case "busy":
        return sendError({ code: "busy" });
    }
  } catch (error) {
    return sendStorageError(error);
  }
}
