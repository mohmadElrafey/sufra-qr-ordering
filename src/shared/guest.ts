/** Names shared by the proxy, which gives every browser its guest id, and the server code that reads it. */
export const GUEST_COOKIE = "sufra_guest";
/** Carries the id to the page being rendered, also on the visit that first sets the cookie. */
export const GUEST_HEADER = "x-sufra-guest";
export const GUEST_COOKIE_SECONDS = 30 * 24 * 60 * 60;
