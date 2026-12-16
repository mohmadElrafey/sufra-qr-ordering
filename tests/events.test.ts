import { expect, it } from "vitest";
import { eventsBetween } from "@/domain/events";
import { viewForTable } from "@/domain/restaurant";
import { emptyRestaurant, move, place, run } from "./helpers";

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
    place("b", 8),
    move("a", "preparing"),
    move("a", "ready"),
    { type: "callStaff", callId: "w", table: 8, kind: "waiter" },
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
    { type: "callStaff", callId: "c", table: 7, kind: "bill" },
  );
  const after = run(before, { type: "closeCall", callId: "c" });
  expect(types(before, after)).toEqual(["billPaid"]);
  expect(types(viewForTable(before, 7), viewForTable(after, 7))).toEqual(["billPaid"]);
});

it("does not take an order that could not be sent for a paid bill", () => {
  const before = emptyRestaurant();
  expect(types(run(before, place("a")), before)).toEqual([]);
});
