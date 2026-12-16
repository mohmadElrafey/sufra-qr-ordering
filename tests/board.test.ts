import { describe, expect, it } from "vitest";
import { sampleCart, seedRestaurant } from "@/domain/seed";
import { keepOrderable } from "@/domain/cart";
import { dayNumbers } from "@/domain/stats";
import { formatElapsed, ticketsIn, urgency, waitingMs } from "@/domain/tickets";
import type { Order } from "@/domain/orders";
import { CONTENT, emptyRestaurant, errorOf, line, MINUTE, move, NOW, place, run } from "./helpers";

const firstOrder = (state: { orders: readonly Order[] }): Order => {
  const order = state.orders[0];
  if (!order) throw new Error("no order");
  return order;
};

describe("ticket clock", () => {
  it("warns at the threshold, not before", () => {
    const order = firstOrder(run(emptyRestaurant(), place("a")));
    expect(urgency(order, NOW + 3 * MINUTE - 1, CONTENT.waits)).toBe("fine");
    expect(urgency(order, NOW + 3 * MINUTE, CONTENT.waits)).toBe("soon");
    expect(urgency(order, NOW + 5 * MINUTE, CONTENT.waits)).toBe("late");
  });

  it("restarts when the food is ready and stops mattering once served", () => {
    const ready = run(emptyRestaurant(), place("a"), move("a", "preparing"), [
      move("a", "ready"),
      NOW + 20 * MINUTE,
    ]);
    expect(waitingMs(firstOrder(ready), NOW + 21 * MINUTE)).toBe(MINUTE);
    const served = run(ready, [move("a", "served"), NOW + 21 * MINUTE]);
    expect(urgency(firstOrder(served), NOW + 500 * MINUTE, CONTENT.waits)).toBe("fine");
  });

  it("formats minutes, long waits and clock skew", () => {
    expect(
      [0, 67_000, 99 * MINUTE + 59_000, 185 * MINUTE, -5000].map((ms) =>
        formatElapsed(ms, (h, m) => `${h}h ${m}m`),
      ),
    ).toEqual(["0:00", "1:07", "99:59", "3h 5m", "0:00"]);
  });

  it("puts the newest ticket first on the new rail and the oldest first everywhere else", () => {
    const state = run(emptyRestaurant(), place("a"), place("b"));
    expect(ticketsIn(state.orders, "new").map((o) => o.id)).toEqual(["b", "a"]);
    const preparing = run(state, move("b", "preparing"), move("a", "preparing"));
    expect(ticketsIn(preparing.orders, "preparing").map((o) => o.id)).toEqual(["a", "b"]);
  });
});

describe("today's numbers", () => {
  it("are zero and unknown on an empty day", () => {
    expect(dayNumbers([])).toEqual({ orders: 0, revenue: 0, averagePrepMs: null, bestSellers: [] });
  });

  it("come from the orders themselves", () => {
    const state = run(
      emptyRestaurant(),
      place("a", 7, [line("tea", { quantity: 3 }), line("salad")]),
      place("b", 8, [line("salad"), line("mango")]),
      place("c", 9, [line("mango")]),
      move("a", "preparing"),
      [move("a", "ready"), NOW + 10 * MINUTE],
      move("b", "preparing"),
      [move("b", "ready"), NOW + 20 * MINUTE],
    );
    expect(dayNumbers(state.orders, 2)).toMatchObject({
      orders: 3,
      revenue: 3 * 25_00 + 2 * 45_00 + 2 * 80_00,
      averagePrepMs: 15 * MINUTE,
      bestSellers: [
        { itemId: "tea", quantity: 3 },
        { itemId: "mango", quantity: 2 },
      ],
    });
  });
});

describe("seeded lunch service", () => {
  const state = seedRestaurant(NOW, "en", CONTENT);

  it("has work on every rail, one late ticket and a free table for the visitor", () => {
    for (const status of ["new", "preparing", "ready", "served"] as const) {
      expect(ticketsIn(state.orders, status).length).toBeGreaterThan(0);
    }
    const late = state.orders.filter((o) => urgency(o, NOW, CONTENT.waits) === "late");
    expect(late).toHaveLength(1);
    expect(state.orders.some((o) => o.table === 7)).toBe(false);
  });

  it("only has times in the past and in order", () => {
    for (const { times } of state.orders) {
      const sequence = [times.new, times.preparing, times.ready, times.served].filter(
        (t) => t !== undefined,
      );
      expect(sequence).toEqual([...sequence].sort((a, b) => a - b));
      expect(Math.max(...sequence)).toBeLessThan(NOW);
      expect(Math.min(...sequence)).toBeGreaterThan(state.openedAt);
    }
  });

  it("gives the visitor a cart that can be sent as it is", () => {
    const cart = sampleCart(state, CONTENT.menu);
    expect(cart.map((l) => l.itemId)).toEqual(["koshari", "lemon-mint"]);
    expect(keepOrderable(cart, CONTENT.menu)).toEqual(cart);
    expect(errorOf(state, place("sample", 7, [...cart]))).toBeNull();
  });
});
