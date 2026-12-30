import { NextResponse, type NextRequest } from "next/server";
import { NO_STORE } from "@/server/http";
import { startDemoSession } from "@/server/staff";

/**
 * The demo link into the kitchen: no password, for visitors who want to see the other side of an
 * order. It starts their session and goes straight on to the kitchen. On a server that does not
 * run the public demo nothing is started, so the kitchen asks them to sign in like anyone else.
 */
export async function GET(request: NextRequest) {
  await startDemoSession();
  return NextResponse.redirect(new URL("/kitchen", request.url), {
    status: 303,
    headers: NO_STORE,
  });
}
