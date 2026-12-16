import { chosenOptions, type MenuItem } from "./menu";

export const VAT_PERCENT = 14;

export type PricedLine = { unitPrice: number; quantity: number };
export type Totals = { subtotal: number; vat: number; total: number };

export function unitPrice(item: MenuItem, choiceIds: readonly string[]): number {
  return chosenOptions(item, choiceIds).reduce((sum, c) => sum + c.price, item.price);
}

/** VAT is rounded once on the whole amount; rounding per line would drift by a few piastres. */
export function totalsFor(lines: readonly PricedLine[]): Totals {
  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
  const vat = Math.round((subtotal * VAT_PERCENT) / 100);
  return { subtotal, vat, total: subtotal + vat };
}
