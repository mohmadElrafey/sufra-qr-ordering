import { describe, expect, it } from "vitest";
import { LIMITS } from "@/domain/limits";
import { cleanNote, openOrders, tableOrders, viewForGuest } from "@/domain/restaurant";
import {
  call,
  emptyRestaurant,
  errorOf,
  line,
  ME,
  MINUTE,
  move,
  NOW,
  OTHER,
  place,
  placeAs,
  run,
} from "./helpers";

describe("placing an order", () => {
  it("prices every line from the menu, ignoring anything the client adds", () => {
    const tampered = {
      ...line("koshari", { choices: ["large", "onions"], quantity: 2 }),
      unitPrice: 1,
    };
    const state = run(emptyRestaurant(), place("a", 7, [tampered]));
    expect(state.orders[0]?.lines[0]?.unitPrice).toBe(110_00);
  });

  it("creates one order when the same submission arrives twice", () => {
    const state = run(emptyRestaurant(), place("a"), place("a"), place("b"));
    expect(state.orders.map((o) => [o.id, o.number])).toEqual([
      ["a", 1],
      ["b", 2],
    ]);
  });

  it("does not let another guest reuse an order id", () => {
    expect(errorOf(run(emptyRestaurant(), place("a")), placeAs(OTHER, "a"))).toBe("order_id_taken");
  });

  it("names the sold-out items, and accepts them again once they are back", () => {
    const soldOut = run(emptyRestaurant(), { type: "setSoldOut", itemId: "salad", soldOut: true });
    const order = place("a", 7, [line("salad"), line("tea"), line("salad", { note: "x" })]);
    expect(errorOf(soldOut, order)).toBe("sold_out");
    const back = run(soldOut, { type: "setSoldOut", itemId: "salad", soldOut: false }, order);
    expect(back.orders).toHaveLength(1);
  });

  it.each([
    ["an unknown item", line("pizza")],
    ["a missing required choice", line("koshari")],
    ["two values for one required choice", line("koshari", { choices: ["regular", "large"] })],
    ["a repeated extra", line("taameya", { choices: ["tahini", "tahini"] })],
    ["an option of another item", line("tea", { choices: ["tahini"] })],
    ["zero quantity", line("tea", { quantity: 0 })],
    ["negative quantity", line("tea", { quantity: -2 })],
    ["a fractional quantity", line("tea", { quantity: 1.5 })],
    ["too many of one line", line("tea", { quantity: LIMITS.quantityPerLine + 1 })],
  ])("rejects %s", (_, bad) => {
    expect(errorOf(emptyRestaurant(), place("a", 7, [bad]))).toBe("invalid_line");
  });

  it("enforces the caps and the table range", () => {
    const ten = line("tea", { quantity: 10 });
    expect(errorOf(emptyRestaurant(), place("a", 7, []))).toBe("empty_order");
    expect(errorOf(emptyRestaurant(), place("a", 7, [ten, ten, ten, line("tea")]))).toBe(
      "order_too_big",
    );
    expect(errorOf(emptyRestaurant(), place("a", 13))).toBe("unknown_table");
  });

  it("stops one guest from piling up open orders, without stopping the others", () => {
    const full = run(
      emptyRestaurant(),
      ...Array.from({ length: LIMITS.openOrdersPerGuest }, (_, i) => place(`o${i}`)),
    );
    expect(errorOf(full, place("one-more"))).toBe("too_many_orders");
    expect(errorOf(full, placeAs(OTHER, "theirs"))).toBeNull();
  });

  it("takes no more orders once the day's limit is reached", () => {
    const [order] = run(emptyRestaurant(), place("a")).orders;
    if (!order) throw new Error("no order");
    const orders = Array.from({ length: LIMITS.ordersPerDay }, (_, i) => ({
      ...order,
      id: `o${i}`,
      guest: String(i).padStart(32, "0"),
    }));
    expect(errorOf({ ...emptyRestaurant(), orders }, place("one-more"))).toBe("too_many_orders");
  });

  it("cleans notes before they reach a ticket", () => {
    expect(cleanNote("  no‮ onion\n\n\u0000please ")).toBe("no onion please");
    expect(Array.from(cleanNote("ب".repeat(500)))).toHaveLength(LIMITS.noteLength);
    expect(cleanNote("<b>hi</b>")).toBe("<b>hi</b>");
  });
});

describe("moving a ticket", () => {
  it("only goes one step forward at a time and records when", () => {
    const placed = run(emptyRestaurant(), place("a"));
    expect(errorOf(placed, move("a", "ready"))).toBe("already_moved");
    const ready = run(
      placed,
      [move("a", "preparing"), NOW + MINUTE],
      [move("a", "ready"), NOW + 9 * MINUTE],
    );
    expect(ready.orders[0]?.times).toEqual({
      new: NOW,
      preparing: NOW + MINUTE,
      ready: NOW + 9 * MINUTE,
    });
    expect(
      errorOf(ready, { type: "moveOrder", moveId: "again", orderId: "a", to: "preparing" }),
    ).toBe("already_moved");
  });

  it("treats a repeated move as done and a competing one as late", () => {
    const moved = run(emptyRestaurant(), place("a"), move("a", "preparing"));
    expect(run(moved, move("a", "preparing"))).toEqual(moved);
    expect(
      errorOf(moved, { type: "moveOrder", moveId: "other-screen", orderId: "a", to: "preparing" }),
    ).toBe("already_moved");
  });

  it("undoes moves in reverse order and forgets the time of the undone step", () => {
    const start = run(emptyRestaurant(), place("a"), place("b"));
    const moved = run(start, move("a", "preparing"), move("b", "preparing"));
    expect(errorOf(moved, { type: "undoMove", moveId: "a-preparing" })).toBe("cannot_undo");
    const undone = run(
      moved,
      { type: "undoMove", moveId: "b-preparing" },
      { type: "undoMove", moveId: "a-preparing" },
    );
    expect(undone).toEqual(start);
    expect(errorOf(undone, { type: "undoMove", moveId: "a-preparing" })).toBe("cannot_undo");
  });

  it("ticks lines only while the ticket is being prepared", () => {
    const tick = { type: "tickLine", orderId: "a", line: 0, done: true } as const;
    const placed = run(emptyRestaurant(), place("a"));
    expect(errorOf(placed, tick)).toBe("already_moved");
    const preparing = run(placed, move("a", "preparing"), tick, tick);
    expect(preparing.orders[0]?.lines[0]?.done).toBe(true);
    expect(errorOf(preparing, { ...tick, line: 4 })).toBe("unknown_order");
  });
});

describe("calls and the bill", () => {
  const callBill = call("c1", "bill");

  it("keeps one open call per guest and kind", () => {
    const state = run(
      emptyRestaurant(),
      call("w1", "waiter"),
      call("w2", "waiter"),
      call("w3", "waiter", OTHER),
    );
    expect(state.calls.map((c) => c.id)).toEqual(["w1", "w3"]);
  });

  it("stops taking calls when too many are waiting, however many guests there seem to be", () => {
    const callers = Array.from({ length: LIMITS.openCalls }, (_, i) =>
      call(`w${i}`, "waiter", i.toString(16).padStart(32, "0")),
    );
    const full = run(emptyRestaurant(), ...callers);
    expect(errorOf(full, call("one-more", "waiter"))).toBe("too_many_calls");
    const answered = run(full, { type: "closeCall", callId: "w0" });
    expect(errorOf(answered, call("one-more", "waiter"))).toBeNull();
  });

  it("lets a guest take back their own call for a waiter, and nobody else's", () => {
    const state = run(emptyRestaurant(), call("w1", "waiter"), call("w2", "waiter", OTHER));
    const cancelled = run(state, { type: "cancelCall", callId: "w1", guest: ME });
    expect(cancelled.calls.map((c) => c.id)).toEqual(["w2"]);
    expect(run(cancelled, { type: "cancelCall", callId: "w2", guest: ME })).toEqual(cancelled);
  });

  it("does not let a guest take back a request for the bill", () => {
    const state = run(emptyRestaurant(), place("a"), callBill);
    expect(run(state, { type: "cancelCall", callId: "c1", guest: ME })).toEqual(state);
  });

  it("has no bill to ask for before the first order", () => {
    expect(errorOf(emptyRestaurant(), callBill)).toBe("nothing_to_pay");
  });

  it("cannot be paid while food is still on its way", () => {
    const state = run(emptyRestaurant(), place("a"), callBill);
    expect(errorOf(state, { type: "closeCall", callId: "c1" })).toBe("orders_still_open");
  });

  it("starts a new bill for the guest once the old one is paid", () => {
    const served = [move("a", "preparing"), move("a", "ready"), move("a", "served")];
    const paid = run(
      emptyRestaurant(),
      place("a"),
      ...served,
      callBill,
      { type: "closeCall", callId: "c1" },
      place("b"),
    );
    expect(openOrders(paid, ME).map((o) => o.id)).toEqual(["b"]);
    expect(paid.calls).toEqual([]);
    expect(errorOf(paid, { type: "undoMove", moveId: "a-served" })).toBe("cannot_undo");
  });

  it("settles one guest's bill without touching another guest at the same table", () => {
    const served = (id: string) => [move(id, "preparing"), move(id, "ready"), move(id, "served")];
    const state = run(
      emptyRestaurant(),
      place("mine"),
      placeAs(OTHER, "theirs"),
      ...served("mine"),
      callBill,
      call("w", "waiter", OTHER),
      { type: "closeCall", callId: "c1" },
    );
    expect(openOrders(state, ME)).toEqual([]);
    expect(tableOrders(state, 7).map((o) => o.id)).toEqual(["theirs"]);
    expect(state.calls.map((c) => c.id)).toEqual(["w"]);
  });
});

describe("what a guest's device receives", () => {
  const state = run(
    emptyRestaurant(),
    place("mine"),
    placeAs(OTHER, "same-table"),
    placeAs(OTHER, "elsewhere", 8),
    call("w", "waiter", OTHER),
    move("same-table", "preparing"),
    { type: "setSoldOut", itemId: "tea", soldOut: true },
  );

  it("holds only that guest's orders and calls, even for someone at the same table", () => {
    const view = viewForGuest(state, ME);
    expect(view.orders.map((o) => o.id)).toEqual(["mine"]);
    expect(view.calls).toEqual([]);
    expect(view.moves).toEqual([]);
    expect(viewForGuest(state, OTHER).orders.map((o) => o.id)).toEqual(["same-table", "elsewhere"]);
  });

  it("holds nothing for a guest who has not ordered, but still what is sold out", () => {
    const view = viewForGuest(state, "c".repeat(32));
    expect(view.orders).toEqual([]);
    expect(view.calls).toEqual([]);
    expect(view.soldOut).toEqual(["tea"]);
  });
});
