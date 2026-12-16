import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DemoApi } from "@/client/api";
import { createLiveStore, POLL_MS } from "@/client/live-store";
import { applyCommand, type Command, type Restaurant } from "@/domain/restaurant";
import type { Snapshot } from "@/shared/protocol";
import { emptyRestaurant, move, NOW, place } from "./helpers";

/** A server in miniature: real rules, plus switches for the network. */
function fakeServer(initial: Restaurant = emptyRestaurant()) {
  let state = initial;
  let version = 1;
  const received: Command[] = [];
  const network = { down: false, dropAnswers: 0, gone: false };
  const snapshot = (): Snapshot => ({ version, now: Date.now(), state });
  const offline = { ok: false, error: { code: "offline" } } as const;

  const api: DemoApi = {
    create: async (startOver) => {
      if (network.down) return offline;
      if (startOver) [state, version] = [initial, 1];
      return { ok: true, value: { id: startOver ? "second" : "first", snapshot: snapshot() } };
    },
    poll: async (_, known) => {
      if (network.down) return offline;
      if (network.gone) return { ok: false, error: { code: "demo_not_found" } };
      return { ok: true, value: known === version ? null : snapshot() };
    },
    send: async (_, command) => {
      if (network.down) return offline;
      received.push(command);
      const outcome = applyCommand(state, command, Date.now());
      if (!outcome.ok) return { ok: false, error: outcome.error, snapshot: snapshot() };
      if (outcome.state !== state) [state, version] = [outcome.state, version + 1];
      if (network.dropAnswers > 0) {
        network.dropAnswers -= 1;
        return offline;
      }
      return { ok: true, value: snapshot() };
    },
  };
  const elsewhere = (command: Command) => {
    const outcome = applyCommand(state, command, Date.now());
    if (outcome.ok) [state, version] = [outcome.state, version + 1];
  };
  return { api, received, network, elsewhere, orders: () => state.orders };
}

const open = (server: ReturnType<typeof fakeServer>, id: string | null = null) =>
  createLiveStore({
    id,
    api: server.api,
    snapshot: { version: 0, now: NOW, state: emptyRestaurant() },
  });

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  vi.stubGlobal("document", Object.assign(new EventTarget(), { visibilityState: "visible" }));
  vi.stubGlobal("window", new EventTarget());
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("live store", () => {
  it("shows an order at once, even before the demo exists, and then confirms it", async () => {
    const server = fakeServer();
    const store = open(server);
    const sent = store.dispatch(place("a"));
    expect(store.getView().restaurant.orders).toHaveLength(1);
    expect(store.getView().sending.has("a")).toBe(true);
    expect(await sent).toBeNull();
    expect(store.getView()).toMatchObject({ id: "first", connection: "live" });
    expect(store.getView().sending.size).toBe(0);
    expect(server.orders()).toHaveLength(1);
  });

  it("creates one order when the answer is lost and the command is sent again", async () => {
    const server = fakeServer();
    server.network.dropAnswers = 1;
    const sent = open(server).dispatch(place("a"));
    await vi.runAllTimersAsync();
    expect(await sent).toBeNull();
    expect(server.received).toHaveLength(2);
    expect(server.orders()).toHaveLength(1);
  });

  it("takes the order back and says why when the network stays down", async () => {
    const server = fakeServer();
    const store = open(server, "first");
    server.network.down = true;
    const sent = store.dispatch(place("a"));
    await vi.runAllTimersAsync();
    expect(await sent).toEqual({ code: "offline" });
    expect(store.getView().restaurant.orders).toHaveLength(0);
  });

  it("sends quick taps in order", async () => {
    const server = fakeServer();
    const store = open(server);
    const results = await Promise.all([
      store.dispatch(place("a")),
      store.dispatch(move("a", "preparing")),
      store.dispatch(move("a", "ready")),
    ]);
    expect(results).toEqual([null, null, null]);
    expect(store.getView().restaurant.orders[0]?.status).toBe("ready");
  });

  it("adopts the server's state when another screen was faster", async () => {
    const server = fakeServer();
    const store = open(server);
    await store.dispatch(place("a"));
    server.elsewhere({ type: "moveOrder", moveId: "other", orderId: "a", to: "preparing" });
    expect(await store.dispatch(move("a", "preparing"))).toEqual({ code: "already_moved" });
    expect(store.getView().restaurant.orders[0]?.status).toBe("preparing");
  });

  it("picks up changes by polling, stops while hidden and resumes when shown", async () => {
    const server = fakeServer();
    const store = open(server);
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(10);
    server.elsewhere(place("a"));
    await vi.advanceTimersByTimeAsync(POLL_MS + 10);
    expect(store.getView().restaurant.orders).toHaveLength(1);

    Object.assign(document, { visibilityState: "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
    server.elsewhere(place("b"));
    await vi.advanceTimersByTimeAsync(60_000);
    expect(store.getView().restaurant.orders).toHaveLength(1);

    Object.assign(document, { visibilityState: "visible" });
    document.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(10);
    expect(store.getView().restaurant.orders).toHaveLength(2);
    stop();
  });

  it("reports a lost connection, recovers, and stops for good once the demo has expired", async () => {
    const server = fakeServer();
    const store = open(server);
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(10);
    server.network.down = true;
    await vi.advanceTimersByTimeAsync(POLL_MS * 5);
    expect(store.getView().connection).toBe("offline");
    server.network.down = false;
    window.dispatchEvent(new Event("online"));
    await vi.advanceTimersByTimeAsync(10);
    expect(store.getView().connection).toBe("live");
    server.network.gone = true;
    await vi.advanceTimersByTimeAsync(POLL_MS + 10);
    expect(store.getView().connection).toBe("gone");
    stop();
  });

  it("starts over with a new demo and forgets the old one", async () => {
    const server = fakeServer();
    const store = open(server);
    await store.dispatch(place("a"));
    expect(await store.startOver()).toBeNull();
    expect(store.getView()).toMatchObject({ id: "second", generation: 1 });
    expect(store.getView().restaurant.orders).toHaveLength(0);
  });
});
