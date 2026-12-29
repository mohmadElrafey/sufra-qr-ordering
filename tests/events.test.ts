import { expect, it } from "vitest";
import { eventsBetween } from "@/domain/events";
import { viewForGuest } from "@/domain/restaurant";
import { call, emptyRestaurant, ME, move, OTHER, place, placeAs, run } from "./helpers";

const types = (before: Parameters<typeof eventsBetween>[0], after: typeof before) =>
  eventsBetween(before, after).map((e) => e.type);

it("reports nothing when nothing happened", () => {
  const state = run(emptyRestaurant(), place("a"));
  expect(types(state, state)).toEqual([]);
  expect(types(state, structuredClone(state))).toEqual([]);
});

it("reports everything that happened between two polls", () => {
  const before = run(emptyRestaurant(), place("a"), {
    type: "setSoldOut",
    itemId: "tea",
    soldOut: true,
  });
  const after = run(
    before,
    placeAs(OTHER, "b", 8),
    move("a", "preparing"),
    move("a", "ready"),
    call("w", "waiter", OTHER, 8),
    { type: "setSoldOut", itemId: "mango", soldOut: true },
    { type: "setSoldOut", itemId: "tea", soldOut: false },
  );
  expect(eventsBetween(before, after)).toMatchObject([
    { type: "orderMoved", order: { id: "a", status: "ready" } },
    { type: "orderArrived", order: { id: "b" } },
    { type: "callArrived", call: { table: 8 } },
    { type: "stockChanged", itemId: "mango", soldOut: true },
    { type: "stockChanged", itemId: "tea", soldOut: false },
  ]);
});

it("reports a paid bill to the kitchen and to the guest, whose orders disappear", () => {
  const before = run(
    emptyRestaurant(),
    place("a"),
    move("a", "preparing"),
    move("a", "ready"),
    move("a", "served"),
    call("c", "bill"),
  );
  const after = run(before, { type: "closeCall", callId: "c" });
  expect(types(before, after)).toEqual(["billPaid"]);
  expect(types(viewForGuest(before, ME), viewForGuest(after, ME))).toEqual(["billPaid"]);
  expect(types(viewForGuest(before, OTHER), viewForGuest(after, OTHER))).toEqual([]);
});

it("does not take the start of a new day for a paid bill", () => {
  const before = run(emptyRestaurant(), place("a"), call("c", "bill"));
  const nextDay = { ...emptyRestaurant(), openedAt: before.openedAt + 24 * 60 * 60_000 };
  expect(types(viewForGuest(before, ME), viewForGuest(nextDay, ME))).toEqual([]);
});

it("does not take an order that could not be sent for a paid bill", () => {
  const before = emptyRestaurant();
  expect(types(run(before, place("a")), before)).toEqual([]);
});
