import type { Content } from "./content";
import { LIMITS } from "./limits";
import { allItems, chosenOptions, findItem, type Menu, type MenuItem } from "./menu";
import {
  advance,
  canMove,
  stepBack,
  type DraftLine,
  type Order,
  type OrderLine,
  type Status,
} from "./orders";
import { subtotalOf, unitPrice } from "./pricing";
import { cleanText } from "./text";

export type CallKind = "waiter" | "bill";
export type TableCall = { id: string; guest: string; table: number; kind: CallKind; at: number };
export type Move = { id: string; orderId: string; from: Status; to: Status };

/** Everything that happens in the restaurant during one service day. */
export type Restaurant = {
  openedAt: number;
  nextNumber: number;
  orders: readonly Order[];
  /** The kitchen's own switches where they differ from the menu. `soldOutItems` gives the result. */
  soldOut: readonly string[];
  restocked: readonly string[];
  calls: readonly TableCall[];
  /** Recent kitchen moves, newest last. Only the newest can be undone. */
  moves: readonly Move[];
};

/** The restaurant at the start of a service day: nothing ordered, nothing sold out. */
export const openRestaurant = (now: number): Restaurant => ({
  openedAt: now,
  nextNumber: 1,
  orders: [],
  soldOut: [],
  restocked: [],
  calls: [],
  moves: [],
});

export type Command =
  | {
      type: "placeOrder";
      orderId: string;
      guest: string;
      table: number;
      lines: readonly DraftLine[];
      /** The sum before VAT that the guest was shown. The order is refused if it is not that sum. */
      expected?: number;
    }
  | { type: "moveOrder"; moveId: string; orderId: string; to: Status }
  | { type: "undoMove"; moveId: string }
  | { type: "tickLine"; orderId: string; line: number; done: boolean }
  | { type: "setSoldOut"; itemId: string; soldOut: boolean }
  | { type: "callStaff"; callId: string; guest: string; table: number; kind: CallKind }
  /** A guest takes back their own call for a waiter. */
  | { type: "cancelCall"; callId: string; guest: string }
  /** The staff answered the call. Closing a bill call means it was paid. */
  | { type: "closeCall"; callId: string };

export type GuestCommand = Extract<Command, { guest: string }>;

/** Guests order and call; everything else is the staff's work. */
export const isGuestCommand = (command: Command): command is GuestCommand => "guest" in command;

export type DomainError =
  | { code: "sold_out"; itemIds: string[] }
  | {
      code:
        | "empty_order"
        | "order_too_big"
        | "invalid_line"
        | "prices_changed"
        | "unknown_table"
        | "too_many_orders"
        | "order_id_taken"
        | "unknown_order"
        | "already_moved"
        | "cannot_undo"
        | "unknown_item"
        | "nothing_to_pay"
        | "too_many_calls"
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
export function applyCommand(
  state: Restaurant,
  command: Command,
  now: number,
  content: Content,
): Outcome {
  switch (command.type) {
    case "placeOrder":
      return placeOrder(state, command, now, content);
    case "moveOrder":
      return moveOrder(state, command, now);
    case "undoMove":
      return undoMove(state, command.moveId);
    case "tickLine":
      return tickLine(state, command);
    case "setSoldOut":
      return setSoldOut(state, command, content.menu);
    case "callStaff":
      return callStaff(state, command, now, content);
    case "cancelCall":
      return cancelCall(state, command);
    case "closeCall":
      return closeCall(state, command.callId, now);
  }
}

type Of<T extends Command["type"]> = Extract<Command, { type: T }>;

function placeOrder(
  state: Restaurant,
  command: Of<"placeOrder">,
  now: number,
  content: Content,
): Outcome {
  const { orderId, guest, table, lines, expected } = command;
  if (!isTable(state, content, table)) return fail("unknown_table");

  const existing = state.orders.find((o) => o.id === orderId);
  if (existing) return existing.guest === guest ? done(state) : fail("order_id_taken");

  if (state.orders.length >= LIMITS.ordersPerDay) return fail("too_many_orders");
  if (openOrders(state, guest).length >= LIMITS.openOrdersPerGuest) return fail("too_many_orders");
  if (lines.length === 0) return fail("empty_order");
  const items = lines.reduce((sum, l) => sum + l.quantity, 0);
  if (lines.length > LIMITS.linesPerOrder || items > LIMITS.itemsPerOrder) {
    return fail("order_too_big");
  }

  const priced: OrderLine[] = [];
  for (const line of lines) {
    const pricedLine = priceLine(line, content.menu);
    if (!pricedLine) return fail("invalid_line");
    priced.push(pricedLine);
  }

  const ordered = lines.map((l) => l.itemId);
  const soldOut = soldOutItems(state, content.menu).filter((id) => ordered.includes(id));
  if (soldOut.length > 0) return { ok: false, error: { code: "sold_out", itemIds: soldOut } };
  if (expected !== undefined && expected !== subtotalOf(priced)) return fail("prices_changed");

  const order: Order = {
    id: orderId,
    number: state.nextNumber,
    guest,
    table,
    lines: priced,
    status: "new",
    times: { new: now },
    settledAt: null,
  };
  return done({ ...state, nextNumber: state.nextNumber + 1, orders: [...state.orders, order] });
}

/** The line as the kitchen gets it, or null if the menu does not offer it like that. */
export function priceLine(line: DraftLine, menu: Menu): OrderLine | null {
  const item = findItem(menu, line.itemId);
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
    name: item.name,
    options: chosenOptions(item, line.choices).map((c) => c.name),
    art: item.art,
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

export function cleanNote(note: string): string {
  return Array.from(cleanText(note)).slice(0, LIMITS.noteLength).join("");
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

/** What guests cannot order now: the menu's own setting, unless the kitchen decided otherwise. */
export function soldOutItems(state: Restaurant, menu: Menu): string[] {
  return allItems(menu)
    .filter((i) => (i.soldOut ? !state.restocked.includes(i.id) : state.soldOut.includes(i.id)))
    .map((i) => i.id);
}

function setSoldOut(state: Restaurant, command: Of<"setSoldOut">, menu: Menu): Outcome {
  const { itemId, soldOut } = command;
  const item = findItem(menu, itemId);
  if (!item) return fail("unknown_item");
  const mark = (ids: readonly string[], on: boolean) => {
    const others = ids.filter((id) => id !== itemId);
    return on ? [...others, itemId] : others;
  };
  return done({
    ...state,
    soldOut: mark(state.soldOut, soldOut && !item.soldOut),
    restocked: mark(state.restocked, !soldOut && item.soldOut),
  });
}

function callStaff(
  state: Restaurant,
  command: Of<"callStaff">,
  now: number,
  content: Content,
): Outcome {
  const { callId, guest, table, kind } = command;
  if (!isTable(state, content, table)) return fail("unknown_table");
  if (state.calls.some((c) => c.id === callId || (c.guest === guest && c.kind === kind))) {
    return done(state);
  }
  if (kind === "bill" && openOrders(state, guest).length === 0) return fail("nothing_to_pay");
  // A guest is only a cookie, so the number of guests is no bound on the number of calls.
  if (state.calls.length >= LIMITS.openCalls) return fail("too_many_calls");
  return done({ ...state, calls: [...state.calls, { id: callId, guest, table, kind, at: now }] });
}

/** Only a call for a waiter can be taken back, and only by the guest who made it. */
function cancelCall(state: Restaurant, command: Of<"cancelCall">): Outcome {
  const mine = (c: TableCall) =>
    c.id === command.callId && c.guest === command.guest && c.kind === "waiter";
  return done(
    state.calls.some(mine) ? { ...state, calls: state.calls.filter((c) => !mine(c)) } : state,
  );
}

function closeCall(state: Restaurant, callId: string, now: number): Outcome {
  const call = state.calls.find((c) => c.id === callId);
  if (!call) return done(state);
  if (call.kind === "waiter") {
    return done({ ...state, calls: state.calls.filter((c) => c.id !== callId) });
  }

  // Closing a bill means it was paid: the guest's orders leave their running bill.
  const bill = openOrders(state, call.guest);
  if (bill.some((o) => o.status !== "served")) return fail("orders_still_open");
  const paid = new Set(bill.map((o) => o.id));
  return done({
    ...state,
    calls: state.calls.filter((c) => c.guest !== call.guest),
    orders: state.orders.map((o) => (paid.has(o.id) ? { ...o, settledAt: now } : o)),
    moves: state.moves.filter((m) => !paid.has(m.orderId)),
  });
}

function replaceOrder(state: Restaurant, order: Order): Restaurant {
  return { ...state, orders: state.orders.map((o) => (o.id === order.id ? order : o)) };
}

/** A guest's unpaid orders, oldest first: what their running bill is made of. */
export function openOrders(state: Restaurant, guest: string): Order[] {
  return state.orders.filter((o) => o.guest === guest && o.settledAt === null);
}

/** Every unpaid order at a table, whoever placed it: what the staff see there. */
export function tableOrders(state: Restaurant, table: number): Order[] {
  return state.orders.filter((o) => o.table === table && o.settledAt === null);
}

/** Guests at a table the owner has just removed can still finish their visit. */
export function isTable(state: Restaurant, content: Content, table: number): boolean {
  if (!Number.isInteger(table) || table < 1) return false;
  return table <= content.tables || tableOrders(state, table).length > 0;
}

/** What a guest's own device may receive: the shared menu state, but only their own orders and calls. */
export function viewForGuest(state: Restaurant, guest: string): Restaurant {
  return {
    ...state,
    orders: openOrders(state, guest),
    calls: state.calls.filter((c) => c.guest === guest),
    moves: [],
  };
}

/**
 * What a staff screen may receive: every order and call, with each guest under another name. A
 * guest's id is what makes a browser that guest, so it leaves the server for no one else.
 */
export function viewForStaff(state: Restaurant, aliasOf: (guest: string) => string): Restaurant {
  return {
    ...state,
    orders: state.orders.map((order) => ({ ...order, guest: aliasOf(order.guest) })),
    calls: state.calls.map((call) => ({ ...call, guest: aliasOf(call.guest) })),
  };
}
