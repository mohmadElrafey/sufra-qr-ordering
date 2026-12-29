import "server-only";
import type { Side } from "@/shared/protocol";
import type { Viewer } from "./http";
import { requestGuest } from "./session";
import { isStaff } from "./staff";

/**
 * Who an API request may answer as. A guest's screen needs that guest's cookie; a staff screen
 * needs a staff session. Null means the request has neither, whatever it asked for.
 */
export async function viewerFor(side: Side): Promise<Viewer | null> {
  if (side === "staff") return (await isStaff()) ? "staff" : null;
  const guest = await requestGuest();
  return guest ? { guest } : null;
}
