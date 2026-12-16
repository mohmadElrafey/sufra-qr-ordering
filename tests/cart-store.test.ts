import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createCartStore } from "@/client/cart-store";
import { line } from "./helpers";

const saved = new Map<string, string>();
beforeEach(() =>
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => void saved.set(key, value),
  }),
);
afterEach(() => {
  vi.unstubAllGlobals();
  saved.clear();
});

const open = (stored: unknown) => {
  saved.set("cart", typeof stored === "string" ? stored : JSON.stringify(stored));
  const store = createCartStore([line("salad")]);
  store.attach("cart");
  return store.get();
};

it("brings back a saved cart", () => {
  const cart = [
    line("tea", { quantity: 2, choices: ["mint"], note: "hot" }),
    { ...line("mango"), name: { en: "Mango", ar: "مانجو" } },
  ];
  expect(open(cart)).toEqual(cart);
  expect(open([])).toEqual([]);
});

it.each([
  ["broken JSON", "{"],
  ["no list", { itemId: "tea" }],
  ["an empty line", [null]],
  ["a quantity as text", [{ ...line("tea"), quantity: "1" }]],
  ["a broken quantity", [line("tea", { quantity: 1.5 })]],
  ["no quantity", [line("tea", { quantity: 0 })]],
  ["choices that are not text", [{ ...line("tea"), choices: [1] }]],
  ["a missing note", [{ itemId: "tea", quantity: 1, choices: [] }]],
  ["half a name", [{ ...line("tea"), name: { en: "Tea" } }]],
])("keeps the cart of the page when the saved one has %s", (_, stored) => {
  expect(open(stored)).toEqual([line("salad")]);
});
