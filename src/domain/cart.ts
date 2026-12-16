import { LIMITS } from "./limits";
import { findItem } from "./menu";
import type { DraftLine } from "./orders";
import { priceLine } from "./restaurant";
import { totalsFor, unitPrice, type Totals } from "./pricing";

export type Cart = readonly DraftLine[];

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

export function addLine(cart: Cart, line: DraftLine): Cart {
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

export function soldOutInCart(cart: Cart, soldOut: readonly string[]): string[] {
  return [...new Set(cart.map((l) => l.itemId))].filter((id) => soldOut.includes(id));
}

export function cartTotals(cart: Cart): Totals {
  return totalsFor(
    cart.flatMap((l) => {
      const item = findItem(l.itemId);
      return item ? [{ unitPrice: unitPrice(item, l.choices), quantity: l.quantity }] : [];
    }),
  );
}

/** A cart read back from the device may be from an older menu; keep only what can still be ordered. */
export function keepOrderable(cart: Cart): Cart {
  return cart.filter((l) => priceLine(l) !== null).reduce<Cart>(addLine, []);
}
