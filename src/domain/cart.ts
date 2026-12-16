import type { Content } from "./content";
import { LIMITS } from "./limits";
import { findItem, type Menu } from "./menu";
import type { DraftLine } from "./orders";
import { priceLine } from "./restaurant";
import { totalsFor, unitPrice, type Totals } from "./pricing";
import type { Text } from "./text";

/** The name is for when the dish leaves the menu while it is in the cart. */
export type CartLine = DraftLine & { name?: Text };
export type Cart = readonly CartLine[];

/** Two lines are the same dish only if the options and the note match too. */
export function lineKey(line: DraftLine): string {
  return JSON.stringify([line.itemId, [...line.choices].sort(), line.note.trim()]);
}

export function countItems(cart: Cart): number {
  return cart.reduce((sum, l) => sum + l.quantity, 0);
}

/** How many more of something still fit in the cart. */
export function roomFor(cart: Cart, line: DraftLine): number {
  const same = cart.find((l) => lineKey(l) === lineKey(line));
  if (!same && cart.length >= LIMITS.linesPerOrder) return 0;
  return Math.min(
    LIMITS.quantityPerLine - (same?.quantity ?? 0),
    LIMITS.itemsPerOrder - countItems(cart),
  );
}

export function addLine(cart: Cart, line: CartLine): Cart {
  const quantity = Math.min(line.quantity, roomFor(cart, line));
  if (quantity <= 0) return cart;
  const key = lineKey(line);
  if (!cart.some((l) => lineKey(l) === key)) return [...cart, { ...line, quantity }];
  return cart.map((l) => (lineKey(l) === key ? { ...l, quantity: l.quantity + quantity } : l));
}

export function changeQuantity(cart: Cart, key: string, by: number): Cart {
  return cart.flatMap((l) => {
    if (lineKey(l) !== key) return [l];
    const quantity = l.quantity + Math.min(by, roomFor(cart, l));
    return quantity > 0 ? [{ ...l, quantity }] : [];
  });
}

export function removeLine(cart: Cart, key: string): Cart {
  return cart.filter((l) => lineKey(l) !== key);
}

/** Why a line cannot be sent as it is. `changed`: the dish is still there, but not with these options. */
export type LineProblem = "sold_out" | "off_menu" | "changed";

export function lineProblem(
  line: DraftLine,
  menu: Menu,
  soldOut: readonly string[],
): LineProblem | null {
  if (!findItem(menu, line.itemId)) return "off_menu";
  if (soldOut.includes(line.itemId)) return "sold_out";
  return priceLine(line, menu) ? null : "changed";
}

/** At today's prices; null once the dish is off the menu. */
export function lineUnitPrice(line: DraftLine, menu: Menu): number | null {
  const item = findItem(menu, line.itemId);
  return item ? unitPrice(item, line.choices) : null;
}

export function cartTotals(cart: Cart, { menu, vatPercent }: Content): Totals {
  const lines = cart.map((l) => ({
    unitPrice: lineUnitPrice(l, menu) ?? 0,
    quantity: l.quantity,
  }));
  return totalsFor(lines, vatPercent);
}

/** Only what the menu accepts as it is. */
export function keepOrderable(cart: Cart, menu: Menu): Cart {
  return cart.filter((l) => priceLine(l, menu) !== null).reduce<Cart>(addLine, []);
}
