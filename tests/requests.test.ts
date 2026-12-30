import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST as send } from "@/app/api/restaurant/commands/route";
import { GET as poll } from "@/app/api/restaurant/route";
import { DELETE as signOut, POST as signIn } from "@/app/api/staff/session/route";
import { GET as demoLink } from "@/app/kitchen/demo/route";
import type { Command } from "@/domain/restaurant";
import { LIMITS } from "@/domain/limits";
import { readJson } from "@/server/http";
import { createMemoryStore } from "@/server/store/memory";
import type { Store } from "@/server/store/types";
import { GUEST_COOKIE } from "@/shared/guest";
import type { Snapshot } from "@/shared/protocol";
import { call, ME, move, OTHER, place, placeAs } from "./helpers";

vi.mock("server-only", () => ({}));

/** One browser's cookies. Each test switches between browsers by swapping the jar. */
type Jar = Map<string, string>;
const browser = vi.hoisted(() => ({
  jar: new Map<string, string>(),
  sameSite: new Map<string, string | undefined>(),
}));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => {
      const value = browser.jar.get(name);
      return value === undefined ? undefined : { value };
    },
    set: (name: string, value: string, options?: { sameSite?: string }) => {
      browser.jar.set(name, value);
      browser.sameSite.set(name, options?.sameSite);
    },
  }),
  headers: async () => new Headers(),
}));

const PASSWORD = "the kitchen's password";
const SITE = "https://sufra.example";
const OWN_PAGE = { host: "sufra.example", origin: SITE, "content-type": "application/json" };

const holder = globalThis as typeof globalThis & { sufraStore?: Store };
beforeEach(() => {
  holder.sufraStore = createMemoryStore({ liveDemos: 5, demoLifetimeMs: 24 * 60 * 60_000 });
  vi.stubEnv("KITCHEN_PASSWORD", PASSWORD);
  vi.stubEnv("ADMIN_PASSWORD", "");
  vi.stubEnv("SESSION_SECRET", "s".repeat(32));
  vi.stubEnv("KITCHEN_DEMO", "");
});

const guestBrowser = (guest: string): Jar => new Map([[GUEST_COOKIE, guest]]);

async function as<T>(jar: Jar, act: () => Promise<T>): Promise<T> {
  browser.jar = jar;
  return act();
}

const sendCommand = (side: string, command: Command, headers: HeadersInit = OWN_PAGE) =>
  send(
    new NextRequest(`${SITE}/api/restaurant/commands?side=${side}`, {
      method: "POST",
      headers,
      body: JSON.stringify(command),
    }),
  );

const read = async (side: string): Promise<{ status: number; orders: string[] }> => {
  const response = await poll(new NextRequest(`${SITE}/api/restaurant?side=${side}`));
  const body = (await response.json()) as Partial<Snapshot>;
  return { status: response.status, orders: body.state?.orders.map((o) => o.id) ?? [] };
};

const staffSignIn = (password: string) =>
  signIn(
    new Request(`${SITE}/api/staff/session`, {
      method: "POST",
      headers: OWN_PAGE,
      body: JSON.stringify({ password }),
    }),
  );

async function staffBrowser(): Promise<Jar> {
  const jar: Jar = new Map();
  expect((await as(jar, () => staffSignIn(PASSWORD))).status).toBe(200);
  return jar;
}

describe("who sees which orders", () => {
  it("gives each guest their own orders and the staff all of them", async () => {
    const [mine, theirs] = [guestBrowser(ME), guestBrowser(OTHER)];
    expect((await as(mine, () => sendCommand("guest", place("a")))).status).toBe(200);
    expect((await as(theirs, () => sendCommand("guest", placeAs(OTHER, "b")))).status).toBe(200);

    expect(await as(mine, () => read("guest"))).toEqual({ status: 200, orders: ["a"] });
    expect(await as(theirs, () => read("guest"))).toEqual({ status: 200, orders: ["b"] });
    expect(await as(guestBrowser("c".repeat(32)), () => read("guest"))).toEqual({
      status: 200,
      orders: [],
    });
    expect(await as(await staffBrowser(), () => read("staff"))).toEqual({
      status: 200,
      orders: ["a", "b"],
    });
  });

  it.each([
    ["a guest", guestBrowser(ME)],
    ["a browser with no cookies", new Map<string, string>()],
    [
      "a forged staff cookie",
      new Map([["sufra_staff", `${Date.now() + 60_000}.${"A".repeat(43)}`]]),
    ],
  ])("does not show the staff's screen to %s", async (_, jar) => {
    await as(guestBrowser(OTHER), () => sendCommand("guest", placeAs(OTHER, "b")));
    expect(await as(jar, () => read("staff"))).toEqual({ status: 401, orders: [] });
  });

  it("never tells the staff's screen who a guest is", async () => {
    await as(guestBrowser(ME), () => sendCommand("guest", place("a")));
    await as(guestBrowser(ME), () => sendCommand("guest", call("c", "bill")));
    await as(guestBrowser(OTHER), () => sendCommand("guest", placeAs(OTHER, "b")));

    const response = await as(await staffBrowser(), () =>
      poll(new NextRequest(`${SITE}/api/restaurant?side=staff`)),
    );
    const text = await response.text();
    expect(text).not.toContain(ME);
    expect(text).not.toContain(OTHER);

    const { state } = JSON.parse(text) as Snapshot;
    const [mine, theirs] = state.orders.map((o) => o.guest);
    expect(mine).not.toBe(theirs);
    // The kitchen still knows whose bill a call is for.
    expect(state.calls.map((c) => c.guest)).toEqual([mine]);
    // The name on the staff's screen is not a way in.
    expect(await as(guestBrowser(mine!), () => read("guest"))).toEqual({ status: 200, orders: [] });
  });

  it("answers a browser without a guest cookie with nothing", async () => {
    expect(await as(new Map(), () => read("guest"))).toEqual({ status: 401, orders: [] });
  });
});

describe("who may do what", () => {
  it("lets only the staff work the kitchen", async () => {
    const guest = guestBrowser(ME);
    await as(guest, () => sendCommand("guest", place("a")));
    const kitchenWork: Command[] = [
      move("a", "preparing"),
      { type: "undoMove", moveId: "m" },
      { type: "tickLine", orderId: "a", line: 0, done: true },
      { type: "setSoldOut", itemId: "tea", soldOut: true },
      { type: "closeCall", callId: "c" },
    ];
    for (const command of kitchenWork) {
      expect((await as(guest, () => sendCommand("guest", command))).status).toBe(401);
      expect((await as(guest, () => sendCommand("staff", command))).status).toBe(401);
    }

    const staff = await staffBrowser();
    expect((await as(staff, () => sendCommand("staff", move("a", "preparing")))).status).toBe(200);
    const response = await as(guest, () =>
      poll(new NextRequest(`${SITE}/api/restaurant?side=guest`)),
    );
    const seen = (await response.json()) as Snapshot;
    expect(seen.state.orders.map((o) => o.status)).toEqual(["preparing"]);
  });

  it("does not let a guest order or call in another guest's name", async () => {
    const guest = guestBrowser(ME);
    for (const command of [
      placeAs(OTHER, "x"),
      call("c", "waiter", OTHER),
      { type: "cancelCall", callId: "c", guest: OTHER } as const,
    ]) {
      expect((await as(guest, () => sendCommand("guest", command))).status).toBe(401);
    }
    expect((await as(new Map(), () => sendCommand("guest", place("x")))).status).toBe(401);
    expect(await as(await staffBrowser(), () => read("staff"))).toMatchObject({ orders: [] });
  });

  it("refuses commands that another site sends through a visitor", async () => {
    const foreign = { ...OWN_PAGE, origin: "https://evil.example" };
    const staff = await staffBrowser();
    await as(guestBrowser(ME), () => sendCommand("guest", place("a")));
    expect(
      (await as(staff, () => sendCommand("staff", move("a", "preparing"), foreign))).status,
    ).toBe(400);
    expect(
      (await as(guestBrowser(ME), () => sendCommand("guest", place("b"), foreign))).status,
    ).toBe(400);
  });

  it("gives one address a limited number of new orders, whatever guest it claims to be", async () => {
    const statuses: number[] = [];
    for (let i = 0; i <= LIMITS.ordersPerAddress; i++) {
      const guest = i.toString(16).padStart(32, "0");
      const order = placeAs(guest, `o${i}`);
      statuses.push((await as(guestBrowser(guest), () => sendCommand("guest", order))).status);
    }
    expect(statuses.filter((status) => status === 200)).toHaveLength(LIMITS.ordersPerAddress);
    expect(statuses.at(-1)).toBe(429);
  });

  it("slows down one address that sends too much", async () => {
    const guest = guestBrowser(ME);
    const statuses = new Set<number>();
    for (let i = 0; i <= LIMITS.guestActionsPerWindow; i++) {
      statuses.add((await as(guest, () => sendCommand("guest", call(`w${i}`, "waiter")))).status);
    }
    expect([...statuses]).toEqual([200, 429]);
  });
});

describe("the staff's sign-in", () => {
  it("takes the right password only, and signing out ends the session", async () => {
    const jar: Jar = new Map();
    expect((await as(jar, () => staffSignIn("not the password"))).status).not.toBe(200);
    expect(jar.size).toBe(0);
    const staff = await staffBrowser();
    expect((await as(staff, () => read("staff"))).status).toBe(200);
    const leave = new Request(`${SITE}/api/staff/session`, { method: "DELETE", headers: OWN_PAGE });
    expect((await as(staff, () => signOut(leave))).status).toBe(200);
    expect((await as(staff, () => read("staff"))).status).toBe(401);
  });

  it("is closed when no password is set", async () => {
    vi.stubEnv("KITCHEN_PASSWORD", "");
    const jar: Jar = new Map();
    expect((await as(jar, () => staffSignIn(PASSWORD))).status).not.toBe(200);
    expect((await as(jar, () => read("staff"))).status).toBe(401);
  });
});

describe("the demo link into the kitchen", () => {
  const follow = () => demoLink(new NextRequest(`${SITE}/kitchen/demo`));

  it("leads to the sign-in and opens nothing on a server without the public demo", async () => {
    const jar: Jar = new Map();
    const response = await as(jar, follow);
    expect(response.headers.get("location")).toBe(`${SITE}/kitchen`);
    expect(jar.size).toBe(0);
    expect((await as(jar, () => read("staff"))).status).toBe(401);
  });

  it("lets a visitor work the kitchen without a password while the demo is on, and no longer", async () => {
    vi.stubEnv("KITCHEN_DEMO", "1");
    await as(guestBrowser(ME), () => sendCommand("guest", place("a")));
    const jar: Jar = new Map();
    const response = await as(jar, follow);
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(`${SITE}/kitchen`);
    // Followed from another site, so the cookie has to survive the way to the kitchen.
    expect(browser.sameSite.get("sufra_staff")).toBe("lax");
    expect(await as(jar, () => read("staff"))).toEqual({ status: 200, orders: ["a"] });
    expect((await as(jar, () => sendCommand("staff", move("a", "preparing")))).status).toBe(200);

    vi.stubEnv("KITCHEN_DEMO", "");
    expect((await as(jar, () => read("staff"))).status).toBe(401);
    expect((await as(jar, () => sendCommand("staff", move("a", "ready")))).status).toBe(401);
  });

  it("does not end the sessions of staff who signed in with the password", async () => {
    vi.stubEnv("KITCHEN_DEMO", "1");
    const staff = await staffBrowser();
    expect(browser.sameSite.get("sufra_staff")).toBe("strict");
    vi.stubEnv("KITCHEN_DEMO", "");
    expect((await as(staff, () => read("staff"))).status).toBe(200);
  });
});

describe("reading a body", () => {
  const post = (body: BodyInit) =>
    new Request("https://sufra.example", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      duplex: "half",
    } as RequestInit);

  it("returns JSON up to the limit, counted in bytes", async () => {
    const value = { note: "شاي 🍵" };
    const size = Buffer.byteLength(JSON.stringify(value));
    expect(await readJson(post(JSON.stringify(value)), size)).toEqual(value);
    expect(await readJson(post(JSON.stringify(value)), size - 1)).toBeUndefined();
    expect(await readJson(post("{"))).toBeUndefined();
  });

  it("keeps characters whole when they are split between two parts", async () => {
    const bytes = new TextEncoder().encode(JSON.stringify(["سفرة"]));
    const parts = new ReadableStream<Uint8Array>({
      start(controller) {
        for (const byte of bytes) controller.enqueue(Uint8Array.of(byte));
        controller.close();
      },
    });
    expect(await readJson(post(parts))).toEqual(["سفرة"]);
  });

  it("stops at the limit when the size was not announced", async () => {
    let sent = 0;
    const endless = new ReadableStream<Uint8Array>({
      pull(controller) {
        sent += 1;
        if (sent > 1000) controller.close();
        else controller.enqueue(new Uint8Array(1024).fill(32));
      },
    });
    expect(await readJson(post(endless), 4096)).toBeUndefined();
    expect(sent).toBeLessThan(10);
  });
});
