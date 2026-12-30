import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { GET as join } from "@/app/join/[token]/route";
import { LIMITS } from "@/domain/limits";
import { createGuestToken, readGuestToken } from "@/server/guest-link";
import { GUEST_COOKIE } from "@/shared/guest";
import { ME, NOW, OTHER } from "./helpers";

vi.mock("server-only", () => ({}));

const env = { SESSION_SECRET: "s".repeat(32) };
const token = createGuestToken(ME, NOW, env) ?? "";

describe("a visitor's own link", () => {
  it("stands for that guest for one day", () => {
    expect(readGuestToken(token, NOW, env)).toBe(ME);
    expect(readGuestToken(token, NOW + LIMITS.dayMs - 1, env)).toBe(ME);
    expect(readGuestToken(token, NOW + LIMITS.dayMs, env)).toBeNull();
  });

  it("is different for every guest and every time, and does not show who the guest is", () => {
    const other = createGuestToken(OTHER, NOW, env) ?? "";
    expect(readGuestToken(other, NOW, env)).toBe(OTHER);
    expect(createGuestToken(ME, NOW, env)).not.toBe(token);
    expect(token).not.toContain(ME);
    expect(Buffer.from(token, "base64url").toString("hex")).not.toContain(ME);
  });

  it("cannot be changed, cut short or read with another secret", () => {
    const flip = (at: number) =>
      token.slice(0, at) + (token[at] === "A" ? "B" : "A") + token.slice(at + 1);
    for (const forged of [
      "",
      ME,
      flip(0),
      flip(20),
      flip(40),
      flip(65),
      token.slice(1),
      `${token}x`,
    ]) {
      expect(readGuestToken(forged, NOW, env)).toBeNull();
    }
    expect(readGuestToken(token, NOW, { SESSION_SECRET: "t".repeat(32) })).toBeNull();
  });

  it("does not exist on a server without a secret, or for something that is not a guest id", () => {
    expect(createGuestToken(ME, NOW, {})).toBeNull();
    expect(createGuestToken(ME, NOW, { SESSION_SECRET: "short" })).toBeNull();
    expect(createGuestToken("table-7", NOW, env)).toBeNull();
    expect(readGuestToken(token, NOW, {})).toBeNull();
  });
});

describe("opening the link", () => {
  const open = async (value: string, headers: HeadersInit = {}) => {
    vi.stubEnv("SESSION_SECRET", env.SESSION_SECRET);
    const request = new NextRequest(`https://sufra.example/join/${value}`, { headers });
    return join(request, { params: Promise.resolve({ token: value }) });
  };
  const live = () => createGuestToken(ME, Date.now(), env) ?? "";
  /** The same link with another first character, whatever that character was. */
  const changed = (link: string) => (link.startsWith("A") ? "B" : "A") + link.slice(1);

  it("makes this browser that guest and shows the menu", async () => {
    const response = await open(live());
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("https://sufra.example/");
    expect(response.cookies.get(GUEST_COOKIE)).toMatchObject({ value: ME, httpOnly: true });
  });

  it.each([
    ["changed", () => open(changed(live()))],
    ["a day old", () => open(token)],
    ["followed from another site", () => open(live(), { "sec-fetch-site": "cross-site" })],
  ])("changes nothing when it is %s, and says the code does not work", async (_, follow) => {
    const response = await follow();
    expect(response.headers.get("location")).toBe("https://sufra.example/join");
    expect(response.cookies.get(GUEST_COOKIE)).toBeUndefined();
  });
});
