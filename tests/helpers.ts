import { toContent, type Content } from "@/domain/content";
import { DEFAULT_DOCUMENT } from "@/domain/default-content";
import type { DraftLine } from "@/domain/orders";
import {
  applyCommand,
  openRestaurant,
  type CallKind,
  type Command,
  type Restaurant,
} from "@/domain/restaurant";

export const NOW = Date.UTC(2026, 0, 15, 13, 0, 0);
export const MINUTE = 60_000;

export const CONTENT: Content = toContent(DEFAULT_DOCUMENT);

/** Two guests, as the proxy would name them. */
export const ME = "a".repeat(32);
export const OTHER = "b".repeat(32);

export const emptyRestaurant = (): Restaurant => openRestaurant(NOW);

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
  guest = ME,
): Command => ({ type: "placeOrder", orderId, guest, table, lines, expected });

/** An order by a guest other than the default one. */
export const placeAs = (guest: string, orderId: string, table = 7): Command =>
  place(orderId, table, undefined, undefined, guest);

export const call = (callId: string, kind: CallKind, guest = ME, table = 7): Command => ({
  type: "callStaff",
  callId,
  guest,
  table,
  kind,
});

export const move = (orderId: string, to: "preparing" | "ready" | "served"): Command => ({
  type: "moveOrder",
  moveId: `${orderId}-${to}`,
  orderId,
  to,
});
