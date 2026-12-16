import { LIMITS, isTable } from "./limits";
import { findItem, type MenuItem } from "./menu";
import {
  advance,
  canMove,
  stepBack,
  type DraftLine,
  type Order,
  type OrderLine,
  type Status,
} from "./orders";
import { unitPrice } from "./pricing";

export type CallKind = "waiter" | "bill";
export type TableCall = { id: string; table: number; kind: CallKind; at: number };
export type Move = { id: string; orderId: string; from: Status; to: Status };

/** Everything that happens in one demo restaurant. */
export type Restaurant = {
  openedAt: number;
  nextNumber: number;
  orders: readonly Order[];
  soldOut: readonly string[];
  calls: readonly TableCall[];
  /** Recent kitchen moves, newest last. Only the newest can be undone. */
  moves: readonly Move[];
  /** Set once a second device opens a table link. */
  phoneJoinedAt: number | null;
};

export type Command =
  | { type: "placeOrder"; orderId: string; table: number; lines: readonly DraftLine[] }
  | { type: "moveOrder"; moveId: string; orderId: string; to: Status }
  | { type: "undoMove"; moveId: string }
  | { type: "tickLine"; orderId: string; line: number; done: boolean }
  | { type: "setSoldOut"; itemId: string; soldOut: boolean }
  | { type: "callStaff"; callId: string; table: number; kind: CallKind }
  | { type: "closeCall"; callId: string }
  | { type: "joinTable"; table: number };

export type DomainError =
  | { code: "sold_out"; itemIds: string[] }
  | {
      code:
        | "empty_order"
        | "order_too_big"
        | "invalid_line"
        | "unknown_table"
        | "too_many_orders"
        | "order_id_taken"
        | "unknown_order"
        | "already_moved"
        | "cannot_undo"
        | "unknown_item"
        | "nothing_to_pay"
        | "orders_still_open";
    };

export type Outcome = { ok: true; state: Restaurant } | { ok: false; error: DomainError };

const done = (state: Restaurant): Outcome => ({ ok: true, state });
const fail = (code: Exclude<DomainError["code"], "sold_out">): Outcome => ({
  ok: false,
  error: { code },
});

/**
 * The only way a restaurant changes. It is pure and every command is safe to repeat, so the server
 * uses it to decide and the browser uses the same function to show the result before the server answers.
 */
export function applyCommand(state: Restaurant, command: Command, now: number): Outcome {
  switch (command.type) {
    case "placeOrder":
      return placeOrder(state, command, now);
    case "moveOrder":
      return moveOrder(state, command, now);
    case "undoMove":
      return undoMove(state, command.moveId);
    case "tickLine":
      return tickLine(state, command);
    case "setSoldOut":
      return setSoldOut(state, command);
    case "callStaff":
      return callStaff(state, command, now);
    case "closeCall":
      return closeCall(state, command.callId, now);
    case "joinTable":
      return state.phoneJoinedAt ? done(state) : done({ ...state, phoneJoinedAt: now });
  }
}

type Of<T extends Command["type"]> = Extract<Command, { type: T }>;

function placeOrder(state: Restaurant, command: Of<"placeOrder">, now: number): Outcome {
  const { orderId, table, lines } = command;
  if (!isTable(table)) return fail("unknown_table");

  const existing = state.orders.find((o) => o.id === orderId);
  if (existing) return existing.table === table ? done(state) : fail("order_id_taken");

  if (state.orders.length >= LIMITS.ordersPerDemo) return fail("too_many_orders");
  if (lines.length === 0) return fail("empty_order");
  const items = lines.reduce((sum, l) => sum + l.quantity, 0);
  if (lines.length > LIMITS.linesPerOrder || items > LIMITS.itemsPerOrder) {
    return fail("order_too_big");
  }

  const priced: OrderLine[] = [];
  for (const line of lines) {
    const pricedLine = priceLine(line);
    if (!pricedLine) return fail("invalid_line");
    priced.push(pricedLine);
  }

  const soldOut = [...new Set(lines.map((l) => l.itemId))].filter((id) =>
    state.soldOut.includes(id),
  );
  if (soldOut.length > 0) return { ok: false, error: { code: "sold_out", itemIds: soldOut } };

  const order: Order = {
    id: orderId,
    number: state.nextNumber,
    table,
    lines: priced,
    status: "new",
    times: { new: now },
    settledAt: null,
  };
  return done({ ...state, nextNumber: state.nextNumber + 1, orders: [...state.orders, order] });
}

export function priceLine(line: DraftLine): OrderLine | null {
  const item = findItem(line.itemId);
  const quantityOk =
    Number.isInteger(line.quantity) &&
    line.quantity >= 1 &&
    line.quantity <= LIMITS.quantityPerLine;
  if (!item || !quantityOk || !choicesAreValid(item, line.choices)) return null;
  return {
    itemId: item.id,
    quantity: line.quantity,
    choices: [...line.choices],
    note: cleanNote(line.note),
    unitPrice: unitPrice(item, line.choices),
    done: false,
  };
}

function choicesAreValid(item: MenuItem, choices: readonly string[]): boolean {
  if (new Set(choices).size !== choices.length) return false;
  const known = item.options.flatMap((g) => g.choices.map((c) => c.id));
  if (!choices.every((id) => known.includes(id))) return false;
  return item.options.every(
    (g) => g.kind === "many" || g.choices.filter((c) => choices.includes(c.id)).length === 1,
  );
}

/** Control and text-direction characters could garble a ticket, so they never reach the kitchen. */
export function cleanNote(note: string): string {
  const plain = note
    .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  return Array.from(plain).slice(0, LIMITS.noteLength).join("");
}

function moveOrder(state: Restaurant, command: Of<"moveOrder">, now: number): Outcome {
  if (state.moves.some((m) => m.id === command.moveId)) return done(state);
  const order = state.orders.find((o) => o.id === command.orderId);
  if (!order) return fail("unknown_order");
  if (!canMove(order.status, command.to)) return fail("already_moved");

  const move: Move = {
    id: command.moveId,
    orderId: order.id,
    from: order.status,
    to: command.to,
  };
  return done({
    ...replaceOrder(state, advance(order, command.to, now)),
    moves: [...state.moves, move].slice(-LIMITS.undoDepth),
  });
}

function undoMove(state: Restaurant, moveId: string): Outcome {
  const last = state.moves.at(-1);
  const order = last && state.orders.find((o) => o.id === last.orderId);
  if (!last || last.id !== moveId || !order) return fail("cannot_undo");
  return done({
    ...replaceOrder(state, stepBack(order, last.from)),
    moves: state.moves.slice(0, -1),
  });
}

function tickLine(state: Restaurant, command: Of<"tickLine">): Outcome {
  const order = state.orders.find((o) => o.id === command.orderId);
  if (!order || !order.lines[command.line]) return fail("unknown_order");
  if (order.status !== "preparing") return fail("already_moved");
  const lines = order.lines.map((l, i) => (i === command.line ? { ...l, done: command.done } : l));
  return done(replaceOrder(state, { ...order, lines }));
}

function setSoldOut(state: Restaurant, command: Of<"setSoldOut">): Outcome {
  if (!findItem(command.itemId)) return fail("unknown_item");
  const others = state.soldOut.filter((id) => id !== command.itemId);
  return done({ ...state, soldOut: command.soldOut ? [...others, command.itemId] : others });
}

function callStaff(state: Restaurant, command: Of<"callStaff">, now: number): Outcome {
  const { callId, table, kind } = command;
  if (!isTable(table)) return fail("unknown_table");
  if (state.calls.some((c) => c.id === callId || (c.table === table && c.kind === kind))) {
    return done(state);
  }
  if (kind === "bill" && openOrders(state, table).length === 0) return fail("nothing_to_pay");
  return done({ ...state, calls: [...state.calls, { id: callId, table, kind, at: now }] });
}

function closeCall(state: Restaurant, callId: string, now: number): Outcome {
  const call = state.calls.find((c) => c.id === callId);
  if (!call) return done(state);
  if (call.kind === "waiter") {
    return done({ ...state, calls: state.calls.filter((c) => c.id !== callId) });
  }

  // Closing a bill means it was paid: the table is free again and its orders leave the running bill.
  const bill = openOrders(state, call.table);
  if (bill.some((o) => o.status !== "served")) return fail("orders_still_open");
  const paid = new Set(bill.map((o) => o.id));
  return done({
    ...state,
    calls: state.calls.filter((c) => c.table !== call.table),
    orders: state.orders.map((o) => (paid.has(o.id) ? { ...o, settledAt: now } : o)),
    moves: state.moves.filter((m) => !paid.has(m.orderId)),
  });
}

function replaceOrder(state: Restaurant, order: Order): Restaurant {
  return { ...state, orders: state.orders.map((o) => (o.id === order.id ? order : o)) };
}

/** The unpaid orders of a table, oldest first: what its running bill is made of. */
export function openOrders(state: Restaurant, table: number): Order[] {
  return state.orders.filter((o) => o.table === table && o.settledAt === null);
}

/** What a guest's own device may receive: the shared menu state, but only their table's orders. */
export function viewForTable(state: Restaurant, table: number): Restaurant {
  return {
    ...state,
    orders: openOrders(state, table),
    calls: state.calls.filter((c) => c.table === table),
    moves: [],
  };
}
