import { NextResponse, type NextRequest } from "next/server";
import { readGuestToken } from "@/server/guest-link";
import { NO_STORE } from "@/server/http";
import { GUEST_COOKIE, guestCookieOptions } from "@/shared/guest";

/**
 * Where a visitor's own QR code leads: this device becomes the same guest as the screen the code
 * was scanned from, and both then show the same orders. A code that does not count leads to the
 * page that says so, and changes nothing.
 */
export async function GET(request: NextRequest, { params }: RouteContext<"/join/[token]">) {
  const leadTo = (path: string) =>
    NextResponse.redirect(new URL(path, request.url), { status: 303, headers: NO_STORE });

  // A link on another site must not turn its visitors into a guest of that site's choosing.
  if (request.headers.get("sec-fetch-site") === "cross-site") return leadTo("/join");
  const guest = readGuestToken((await params).token, Date.now());
  if (!guest) return leadTo("/join");

  const response = leadTo("/");
  const secure = process.env.NODE_ENV !== "development";
  response.cookies.set(GUEST_COOKIE, guest, guestCookieOptions(secure));
  return response;
}
