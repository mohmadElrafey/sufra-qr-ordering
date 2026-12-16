import type { Order, Status } from "./orders";

export type Urgency = "fine" | "soon" | "late";

const MINUTE = 60_000;

/** Minutes after which a ticket needs attention. A cooked plate goes cold fastest. */
const THRESHOLDS: Record<Exclude<Status, "served">, { soon: number; late: number }> = {
  new: { soon: 3, late: 5 },
  preparing: { soon: 12, late: 16 },
  ready: { soon: 2, late: 4 },
};

/** Until the food is ready the clock shows the guest's whole wait, then how long the plate has stood. */
export function waitingMs(order: Order, now: number): number {
  const since = order.status === "ready" ? (order.times.ready ?? now) : order.times.new;
  return Math.max(0, now - since);
}

export function urgency(order: Order, now: number): Urgency {
  if (order.status === "served") return "fine";
  const minutes = waitingMs(order, now) / MINUTE;
  const { soon, late } = THRESHOLDS[order.status];
  if (minutes >= late) return "late";
  return minutes >= soon ? "soon" : "fine";
}

/**
 * New tickets come out of the printer at the top of the rail. From then on the kitchen works in
 * order of arrival, so the oldest ticket leads.
 */
export function ticketsIn(orders: readonly Order[], status: Status): Order[] {
  const newestFirst = status === "new" || status === "served";
  return orders
    .filter((o) => o.status === status)
    .sort((a, b) => (newestFirst ? b.number - a.number : a.number - b.number));
}

/** 4:07 up to 99 minutes. Longer waits (a demo left open) drop the seconds and need words. */
export function formatElapsed(
  ms: number,
  long: (hours: number, minutes: number) => string,
): string {
  const seconds = Math.floor(Math.max(0, ms) / 1000);
  const minutes = Math.floor(seconds / 60);
  if (minutes < 100) return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
  return long(Math.floor(minutes / 60), minutes % 60);
}
