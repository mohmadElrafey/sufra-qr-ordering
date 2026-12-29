import type { Order } from "./orders";
import type { Restaurant, TableCall } from "./restaurant";

export type RestaurantEvent =
  | { type: "orderArrived"; order: Order }
  | { type: "orderMoved"; order: Order }
  | { type: "callArrived"; call: TableCall }
  | { type: "stockChanged"; itemId: string; soldOut: boolean }
  | { type: "billPaid"; table: number };

const added = (before: readonly string[], after: readonly string[]) =>
  after.filter((id) => !before.includes(id));

/** What happened between two states, however many steps lie in between (a poll can skip several). */
export function eventsBetween(before: Restaurant, after: Restaurant): RestaurantEvent[] {
  if (before === after) return [];
  // A new service day is an empty board, not a row of events: nobody paid, nothing was served.
  if (before.openedAt !== after.openedAt) return [];
  const known = new Map(before.orders.map((o) => [o.id, o]));
  const orders = after.orders.flatMap<RestaurantEvent>((order) => {
    const old = known.get(order.id);
    if (!old) return [{ type: "orderArrived", order }];
    return old.status === order.status ? [] : [{ type: "orderMoved", order }];
  });
  const calls = after.calls
    .filter((call) => !before.calls.some((c) => c.id === call.id))
    .map((call) => ({ type: "callArrived", call }) as const);
  const stock = [
    ...added(before.soldOut, after.soldOut).map((id) => [id, true] as const),
    ...added(after.soldOut, before.soldOut).map((id) => [id, false] as const),
    ...added(after.restocked, before.restocked).map((id) => [id, true] as const),
    ...added(before.restocked, after.restocked).map((id) => [id, false] as const),
  ].map(([itemId, soldOut]) => ({ type: "stockChanged", itemId, soldOut }) as const);

  // A bill call only closes by being paid. Orders alone do not tell: a guest's view loses them both
  // when they are settled and when an order could not be sent after all.
  const paid = before.calls
    .filter((call) => call.kind === "bill" && !after.calls.some((c) => c.id === call.id))
    .map(({ table }) => ({ type: "billPaid", table }) as const);

  return [...orders, ...calls, ...stock, ...paid];
}
