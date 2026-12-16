import { chosenOptions, type MenuItem } from "./menu";

export type PricedLine = { unitPrice: number; quantity: number };
export type Totals = { subtotal: number; vat: number; total: number };

export function unitPrice(item: MenuItem, choiceIds: readonly string[]): number {
  return chosenOptions(item, choiceIds).reduce((sum, c) => sum + c.price, item.price);
}

export function subtotalOf(lines: readonly PricedLine[]): number {
  return lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
}

/** VAT is rounded once on the whole amount; rounding per line would drift by a few piastres. */
export function totalsFor(lines: readonly PricedLine[], vatPercent: number): Totals {
  const subtotal = subtotalOf(lines);
  const vat = Math.round((subtotal * vatPercent) / 100);
  return { subtotal, vat, total: subtotal + vat };
}
