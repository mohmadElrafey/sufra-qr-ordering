import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/demo/route";
import { readJson } from "@/server/http";
import { createMemoryStore } from "@/server/store/memory";
import type { Store } from "@/server/store/types";

vi.mock("server-only", () => ({}));
const setCookie = vi.hoisted(() => vi.fn());
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => undefined, set: setCookie }),
  headers: async () => new Headers(),
}));

const holder = globalThis as typeof globalThis & { sufraStore?: Store };
let store: Store;
beforeEach(() => {
  setCookie.mockClear();
  store = createMemoryStore({ liveDemos: 5, demoLifetimeMs: 24 * 60 * 60_000 });
  holder.sufraStore = store;
});

describe("creating a demo", () => {
  const create = (headers: HeadersInit, body?: BodyInit) =>
    POST(
      new Request("https://sufra.example/api/demo", {
        method: "POST",
        headers: { host: "sufra.example", ...headers },
        body,
      }),
    );

  it("works from the site's own page", async () => {
    const own = { origin: "https://sufra.example", "content-type": "application/json" };
    expect((await create(own, "{}")).status).toBe(200);
    expect(await store.countDemos(Date.now())).toBe(1);
    expect(setCookie).toHaveBeenCalledOnce();
  });

  it.each([
    ["a form on another site", { origin: "https://evil.example" }],
    ["a sandboxed frame", { origin: "null" }],
    ["no page at all", {}],
  ])("is refused for %s, and leaves the visitor's own demo alone", async (_, headers) => {
    expect((await create(headers)).status).toBe(400);
    expect(await store.countDemos(Date.now())).toBe(0);
    expect(setCookie).not.toHaveBeenCalled();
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
