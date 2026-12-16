import type { Order } from "./orders";
import { totalsFor } from "./pricing";

export type DayNumbers = {
  orders: number;
  /** Before VAT, which is collected for the tax authority and is not income. */
  revenue: number;
  /** From the guest pressing send until the food is ready. */
  averagePrepMs: number | null;
  bestSellers: { itemId: string; quantity: number }[];
};

export function dayNumbers(orders: readonly Order[], top = 5): DayNumbers {
  const prepTimes = orders.flatMap((o) => (o.times.ready ? [o.times.ready - o.times.new] : []));
  const sold = new Map<string, number>();
  for (const line of orders.flatMap((o) => o.lines)) {
    sold.set(line.itemId, (sold.get(line.itemId) ?? 0) + line.quantity);
  }
  return {
    orders: orders.length,
    revenue: totalsFor(orders.flatMap((o) => o.lines)).subtotal,
    averagePrepMs: prepTimes.length
      ? prepTimes.reduce((sum, t) => sum + t, 0) / prepTimes.length
      : null,
    bestSellers: [...sold]
      .map(([itemId, quantity]) => ({ itemId, quantity }))
      .sort((a, b) => b.quantity - a.quantity || a.itemId.localeCompare(b.itemId))
      .slice(0, top),
  };
}
