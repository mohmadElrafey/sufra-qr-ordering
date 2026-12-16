import type { Order, OrderLine } from "./orders";
import { subtotalOf } from "./pricing";

export type DayNumbers = {
  orders: number;
  /** Before VAT, which is collected for the tax authority and is not income. */
  revenue: number;
  /** From the guest pressing send until the food is ready. */
  averagePrepMs: number | null;
  /** Named as on the latest order, because the dish may have left the menu since. */
  bestSellers: (Pick<OrderLine, "itemId" | "name" | "art"> & { quantity: number })[];
};

export function dayNumbers(orders: readonly Order[], top = 5): DayNumbers {
  const prepTimes = orders.flatMap((o) => (o.times.ready ? [o.times.ready - o.times.new] : []));
  const lines = orders.flatMap((o) => o.lines);
  const sold = new Map<string, DayNumbers["bestSellers"][number]>();
  for (const { itemId, name, art, quantity } of lines) {
    const before = sold.get(itemId)?.quantity ?? 0;
    sold.set(itemId, { itemId, name, art, quantity: before + quantity });
  }
  return {
    orders: orders.length,
    revenue: subtotalOf(lines),
    averagePrepMs: prepTimes.length
      ? prepTimes.reduce((sum, t) => sum + t, 0) / prepTimes.length
      : null,
    bestSellers: [...sold.values()]
      .sort((a, b) => b.quantity - a.quantity || a.itemId.localeCompare(b.itemId))
      .slice(0, top),
  };
}
