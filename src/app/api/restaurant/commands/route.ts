import type { NextRequest } from "next/server";
import { LIMITS } from "@/domain/limits";
import { isGuestCommand, type GuestCommand } from "@/domain/restaurant";
import { executeCommand } from "@/server/house";
import {
  readJson,
  sendError,
  sendJson,
  sendStorageError,
  toSnapshot,
  visitorKey,
} from "@/server/http";
import { isSameOrigin } from "@/server/same-origin";
import { requestGuest } from "@/server/session";
import { isStaff } from "@/server/staff";
import { getStore } from "@/server/store";
import type { Store } from "@/server/store/types";
import { viewerFor } from "@/server/viewer";
import { commandSchema, viewSchema } from "@/shared/protocol";

/** Whether this address has sent more than its share. Orders have a tighter budget of their own. */
async function overTheLimit(store: Store, command: GuestCommand, headers: Headers, now: number) {
  const actions = store.countHit(visitorKey("guest", headers), LIMITS.guestWindowMs, now);
  const orders =
    command.type === "placeOrder"
      ? store.countHit(visitorKey("order", headers), LIMITS.orderWindowMs, now)
      : 0;
  const [sent, ordered] = await Promise.all([actions, orders]);
  return sent > LIMITS.guestActionsPerWindow || ordered > LIMITS.ordersPerAddress;
}

/**
 * The single entry point for every change. Who may send what is decided here: a guest orders and
 * calls in their own name only, and everything that moves a ticket needs a staff session.
 */
export async function POST(request: NextRequest) {
  // Another site could otherwise order or work the kitchen through its visitors.
  if (!isSameOrigin(request.headers)) return sendError({ code: "bad_request" });
  const now = Date.now();
  const view = viewSchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  const command = commandSchema.safeParse(await readJson(request));
  if (!command.success || !view.success) return sendError({ code: "bad_request" });

  const viewer = await viewerFor(view.data.side);
  if (!viewer) return sendError({ code: "signed_out" });

  try {
    const store = getStore();
    if (isGuestCommand(command.data)) {
      // A page that holds another id than the browser's cookie (two first tabs at once) must load again.
      if (command.data.guest !== (await requestGuest())) return sendError({ code: "signed_out" });
      if (await overTheLimit(store, command.data, request.headers, now)) {
        return sendError({ code: "too_many_requests" });
      }
    } else {
      if (!(await isStaff())) return sendError({ code: "signed_out" });
      // The demo link lets anyone in, so the kitchen has a budget too.
      const sent = await store.countHit(
        visitorKey("staff", request.headers),
        LIMITS.guestWindowMs,
        now,
      );
      if (sent > LIMITS.staffActionsPerWindow) return sendError({ code: "too_many_requests" });
    }

    const execution = await executeCommand(store, command.data, now);
    if (execution.result === "busy") return sendError({ code: "busy" });
    const snapshot = toSnapshot(
      execution.demo,
      execution.published,
      now,
      viewer,
      view.data.content,
    );
    return execution.result === "ok" ? sendJson(snapshot) : sendError(execution.error, snapshot);
  } catch (error) {
    return sendStorageError(error);
  }
}
