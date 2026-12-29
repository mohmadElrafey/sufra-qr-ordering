import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Known, RestaurantApi } from "@/client/api";
import { createLiveStore, POLL_MS } from "@/client/live-store";
import type { Content } from "@/domain/content";
import { applyCommand, openRestaurant, type Command, type Restaurant } from "@/domain/restaurant";
import type { FullSnapshot } from "@/shared/protocol";
import { CONTENT, emptyRestaurant, line, move, NOW, place } from "./helpers";

/** A server in miniature: real rules, plus switches for the network. */
function fakeServer(initial: Restaurant = emptyRestaurant()) {
  let state = initial;
  let version = 1;
  let published = { version: 0, content: CONTENT };
  const received: Command[] = [];
  const network = { down: false, dropAnswers: 0, signedOut: false };
  const snapshot = (): FullSnapshot => ({ version, now: Date.now(), state, published });
  const isCurrent = (known: Known) =>
    known.restaurant === version && known.content === published.version;
  const offline = { ok: false, error: { code: "offline" } } as const;

  const api: RestaurantApi = {
    poll: async (known) => {
      if (network.down) return offline;
      if (network.signedOut) return { ok: false, error: { code: "signed_out" } };
      return { ok: true, value: isCurrent(known) ? null : snapshot() };
    },
    send: async (command) => {
      if (network.down) return offline;
      received.push(command);
      const outcome = applyCommand(state, command, Date.now(), published.content);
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
    const outcome = applyCommand(state, command, Date.now(), published.content);
    if (outcome.ok) [state, version] = [outcome.state, version + 1];
  };
  const publish = (content: Content) => {
    published = { version: published.version + 1, content };
  };
  /** The store opens a new, empty day, and its versions start again. */
  const newDay = () => {
    [state, version] = [openRestaurant(state.openedAt + 24 * 60 * 60_000), 1];
  };
  return { api, received, network, elsewhere, publish, newDay, orders: () => state.orders };
}

const open = (server: ReturnType<typeof fakeServer>) =>
  createLiveStore({
    api: server.api,
    snapshot: {
      version: 0,
      now: NOW,
      state: emptyRestaurant(),
      published: { version: 0, content: CONTENT },
    },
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
  it("shows an order at once and then confirms it", async () => {
    const server = fakeServer();
    const store = open(server);
    const sent = store.dispatch(place("a"));
    expect(store.getView().restaurant.orders).toHaveLength(1);
    expect(store.getView().sending.has("a")).toBe(true);
    expect(await sent).toBeNull();
    expect(store.getView().connection).toBe("live");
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
    const store = open(server);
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

  it("reports a lost connection, recovers, and stops asking once the session has ended", async () => {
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
    server.network.signedOut = true;
    await vi.advanceTimersByTimeAsync(POLL_MS + 10);
    expect(store.getView().connection).toBe("signed_out");
    server.network.signedOut = false;
    server.elsewhere(place("later"));
    await vi.advanceTimersByTimeAsync(POLL_MS * 20);
    expect(store.getView().restaurant.orders).toHaveLength(0);
    stop();
  });

  it("picks up content the owner saved, also when the restaurant itself did not change", async () => {
    const server = fakeServer();
    const store = open(server);
    const stop = store.start();
    await vi.advanceTimersByTimeAsync(10);
    const listener = vi.fn();
    store.subscribe(listener);
    server.publish({ ...CONTENT, name: { en: "New name", ar: "اسم جديد" } });
    await vi.advanceTimersByTimeAsync(POLL_MS + 10);
    expect(store.getView().content.name.en).toBe("New name");
    expect(listener).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(POLL_MS + 10);
    expect(listener).toHaveBeenCalledTimes(1);
    stop();
  });

  it("learns about a dish that just left the menu from the refused order", async () => {
    const server = fakeServer();
    const store = open(server);
    await store.dispatch(place("a", 7, [line("tea")]));
    server.publish({ ...CONTENT, menu: CONTENT.menu.filter((c) => c.id !== "drinks") });
    expect(await store.dispatch(place("b", 7, [line("tea")]))).toEqual({ code: "invalid_line" });
    expect(store.getView().content.menu.some((c) => c.id === "drinks")).toBe(false);
    expect(store.getView().restaurant.orders.map((o) => o.lines[0]?.name.en)).toEqual(["Mint tea"]);
  });

  it("moves to the next service day, whose versions start again", async () => {
    const server = fakeServer();
    const store = open(server);
    const stop = store.start();
    await store.dispatch(place("a"));
    await store.dispatch(place("b"));
    server.newDay();
    await vi.advanceTimersByTimeAsync(POLL_MS + 10);
    expect(store.getView().restaurant.orders).toHaveLength(0);
    expect(await store.dispatch(place("c"))).toBeNull();
    expect(store.getView().restaurant.orders.map((o) => o.number)).toEqual([1]);
    stop();
  });
});
