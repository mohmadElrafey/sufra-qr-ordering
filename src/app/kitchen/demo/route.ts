import { NextResponse, type NextRequest } from "next/server";
import { NO_STORE } from "@/server/http";
import { startDemoSession } from "@/server/staff";

/**
 * The demo link into the kitchen: no password, for visitors who want to see the other side of an
 * order. On a server that does not run the public demo it leads to the sign-in like any other visit.
 */
export async function GET(request: NextRequest) {
  if (!(await startDemoSession())) {
    return NextResponse.redirect(new URL("/kitchen", request.url), {
      status: 303,
      headers: NO_STORE,
    });
  }
  // The session cookie is SameSite=Strict, so a redirect that began on another site would arrive
  // at the kitchen without it. A page that moves on by itself starts a visit of this site's own.
  const page = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=/kitchen"><title>Sufra</title></head><body><p><a href="/kitchen">Open the kitchen</a></p></body></html>`;
  return new NextResponse(page, {
    headers: { "Content-Type": "text/html; charset=utf-8", ...NO_STORE },
  });
}
