import { toContent, type Content } from "@/domain/content";
import { DEFAULT_DOCUMENT } from "@/domain/default-content";
import type { DraftLine } from "@/domain/orders";
import { applyCommand, type Command, type Restaurant } from "@/domain/restaurant";

export const NOW = Date.UTC(2026, 0, 15, 13, 0, 0);
export const MINUTE = 60_000;

export const CONTENT: Content = toContent(DEFAULT_DOCUMENT);

export const emptyRestaurant = (): Restaurant => ({
  openedAt: NOW,
  nextNumber: 1,
  orders: [],
  soldOut: [],
  restocked: [],
  calls: [],
  moves: [],
  phoneJoinedAt: null,
  visitorTable: 7,
});

export const line = (itemId: string, over: Partial<DraftLine> = {}): DraftLine => ({
  itemId,
  quantity: 1,
  choices: [],
  note: "",
  ...over,
});

/** Applies commands that are all expected to succeed. */
export function run(state: Restaurant, ...commands: (Command | [Command, number])[]): Restaurant {
  return commands.reduce<Restaurant>((current, entry) => {
    const [command, at] = Array.isArray(entry) ? entry : [entry, NOW];
    const outcome = applyCommand(current, command, at, CONTENT);
    if (!outcome.ok) throw new Error(`${command.type} failed: ${outcome.error.code}`);
    return outcome.state;
  }, state);
}

export function errorOf(
  state: Restaurant,
  command: Command,
  content: Content = CONTENT,
): string | null {
  const outcome = applyCommand(state, command, NOW, content);
  return outcome.ok ? null : outcome.error.code;
}

export const place = (
  orderId: string,
  table = 7,
  lines: DraftLine[] = [line("salad")],
  expected?: number,
): Command => ({ type: "placeOrder", orderId, table, lines, expected });

export const move = (orderId: string, to: "preparing" | "ready" | "served"): Command => ({
  type: "moveOrder",
  moveId: `${orderId}-${to}`,
  orderId,
  to,
});
