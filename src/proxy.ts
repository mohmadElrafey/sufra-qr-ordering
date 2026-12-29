import { NextResponse, type NextRequest } from "next/server";
import { GUEST_COOKIE, GUEST_COOKIE_SECONDS, GUEST_HEADER } from "@/shared/guest";
import { guestIdSchema } from "@/shared/protocol";

const newGuestId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");

/**
 * Runs before every page. Sets a fresh CSP nonce, which Next.js reads from the request header and
 * applies, and makes sure the browser has a guest id: orders belong to that id, so two visitors
 * never see each other's.
 */
export function proxy(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const isDev = process.env.NODE_ENV === "development";
  const policy = [
    "default-src 'self'",
    // React needs eval in development only.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    // React writes style attributes, which a nonce cannot cover.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    `connect-src 'self'${isDev ? " ws:" : ""}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

  const known = guestIdSchema.safeParse(request.cookies.get(GUEST_COOKIE)?.value);
  const guest = known.success ? known.data : newGuestId();

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("Content-Security-Policy", policy);
  // Always overwritten, so the page never trusts a value the visitor sent.
  requestHeaders.set(GUEST_HEADER, guest);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", policy);
  if (!known.success) {
    response.cookies.set(GUEST_COOKIE, guest, {
      httpOnly: true,
      sameSite: "lax",
      secure: !isDev,
      maxAge: GUEST_COOKIE_SECONDS,
      path: "/",
    });
  }
  return response;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|.*\\.(?:svg|png|ico|txt)$).*)"],
};
