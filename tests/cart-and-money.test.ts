import { describe, expect, it } from "vitest";
import {
  addLine,
  cartTotals,
  changeQuantity,
  countItems,
  keepOrderable,
  lineKey,
  lineProblem,
} from "@/domain/cart";
import { LIMITS } from "@/domain/limits";
import { defaultChoices } from "@/domain/menu";
import { totalsFor } from "@/domain/pricing";
import { CONTENT, line } from "./helpers";

describe("money", () => {
  it("rounds VAT once, on the total", () => {
    // 3 x 0.25 at 14% is 0.105; rounding each line first would give 0.12.
    const lines = [
      { unitPrice: 25, quantity: 1 },
      { unitPrice: 25, quantity: 1 },
      { unitPrice: 25, quantity: 1 },
    ];
    expect(totalsFor(lines, 14)).toEqual({ subtotal: 75, vat: 11, total: 86 });
    expect(totalsFor([], 14)).toEqual({ subtotal: 0, vat: 0, total: 0 });
  });

  it("adds paid options to the dish before multiplying", () => {
    const cart = [line("koshari", { choices: ["large", "onions"], quantity: 2 }), line("tea")];
    expect(cartTotals(cart, CONTENT)).toEqual({ subtotal: 245_00, vat: 34_30, total: 279_30 });
  });
});

describe("cart", () => {
  it("merges a dish only when options and note match", () => {
    const a = line("taameya", { choices: ["tahini", "bread"] });
    const sameOtherOrder = line("taameya", { choices: ["bread", "tahini"] });
    const withNote = line("taameya", { choices: ["tahini", "bread"], note: "crispy" });
    const cart = [a, sameOtherOrder, withNote].reduce(addLine, [] as ReturnType<typeof addLine>);
    expect(cart.map((l) => l.quantity)).toEqual([2, 1]);
  });

  it("stops at the per-line and per-order limits", () => {
    const nine = line("tea", { quantity: 9 });
    expect(addLine(addLine([], nine), nine)[0]?.quantity).toBe(LIMITS.quantityPerLine);
    const full = ["tea", "salad", "mango", "bechamel"].reduce(
      (cart, id) => addLine(cart, line(id, { quantity: 10 })),
      [] as ReturnType<typeof addLine>,
    );
    expect(countItems(full)).toBe(LIMITS.itemsPerOrder);
  });

  it("drops a line when its quantity reaches zero", () => {
    const cart = addLine([], line("tea"));
    expect(changeQuantity(cart, lineKey(line("tea")), -1)).toEqual([]);
  });

  it("says why a line cannot be sent", () => {
    const problems = [line("tea"), line("salad"), line("gone"), line("koshari")].map((l) =>
      lineProblem(l, CONTENT.menu, ["tea", "mango"]),
    );
    expect(problems).toEqual(["sold_out", null, "off_menu", "changed"]);
  });

  it("drops lines from storage that the menu no longer accepts", () => {
    expect(keepOrderable([line("gone"), line("koshari"), line("tea")], CONTENT.menu)).toEqual([
      line("tea"),
    ]);
  });
});

it("has a consistent menu: unique ids, both languages, valid defaults", () => {
  const items = CONTENT.menu.flatMap((c) => c.items);
  expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
  for (const item of items) {
    const choices = item.options.flatMap((g) => g.choices);
    expect(new Set(choices.map((c) => c.id)).size).toBe(choices.length);
    for (const t of [item.name, item.description, ...choices.map((c) => c.name)]) {
      expect(t.en.length * t.ar.length).toBeGreaterThan(0);
    }
    expect(
      keepOrderable([line(item.id, { choices: defaultChoices(item) })], CONTENT.menu),
    ).toHaveLength(1);
  }
});
