import type { NextRequest } from "next/server";
import { executeCommand } from "@/server/demos";
import { readJson, sendError, sendJson, sendStorageError, toSnapshot } from "@/server/http";
import { getStore } from "@/server/store";
import { commandSchema, demoIdSchema, viewSchema } from "@/shared/protocol";

/** The single entry point for every change, from guests and kitchen alike. */
export async function POST(
  request: NextRequest,
  { params }: RouteContext<"/api/demo/[id]/commands">,
) {
  const now = Date.now();
  const id = demoIdSchema.safeParse((await params).id);
  if (!id.success) return sendError({ code: "demo_not_found" });
  const view = viewSchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  const command = commandSchema.safeParse(await readJson(request));
  if (!command.success || !view.success) return sendError({ code: "bad_request" });

  try {
    const execution = await executeCommand(getStore(), id.data, command.data, now);
    if (execution.result === "missing") return sendError({ code: "demo_not_found" });
    if (execution.result === "busy") return sendError({ code: "busy" });
    const snapshot = toSnapshot(execution.demo, execution.published, now, view.data);
    return execution.result === "ok" ? sendJson(snapshot) : sendError(execution.error, snapshot);
  } catch (error) {
    return sendStorageError(error);
  }
}
