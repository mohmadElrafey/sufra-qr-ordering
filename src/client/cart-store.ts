import { addLine, type Cart, type CartLine } from "@/domain/cart";
import type { Text } from "@/domain/text";

const isString = (value: unknown) => typeof value === "string";
const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;
const isText = (value: unknown): value is Text =>
  isObject(value) && isString(value.en) && isString(value.ar);

/** Written out by hand: a schema library would be a tenth of everything a guest's phone downloads. */
const isCartLine = (value: unknown): value is CartLine =>
  isObject(value) &&
  isString(value.itemId) &&
  Number.isSafeInteger(value.quantity) &&
  Number(value.quantity) > 0 &&
  Array.isArray(value.choices) &&
  value.choices.every(isString) &&
  isString(value.note) &&
  (value.name === undefined || isText(value.name));

/** The cart belongs to the device until it is sent; it survives a reload through localStorage. */
export function createCartStore(initial: Cart) {
  let cart = initial;
  let key: string | null = null;
  const listeners = new Set<() => void>();

  const emit = () => {
    for (const listener of listeners) listener();
  };

  // Storage can be full or blocked; the cart then simply lives as long as the page.
  const save = () => {
    try {
      if (key) localStorage.setItem(key, JSON.stringify(cart));
    } catch {}
  };

  // Dishes that left the menu stay in the cart, where the guest is told about them.
  const load = (from: string): Cart | null => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(from) ?? "null");
      const isCart = Array.isArray(saved) && saved.every(isCartLine);
      return isCart ? saved.reduce<Cart>(addLine, []) : null;
    } catch {
      return null;
    }
  };

  return {
    get: () => cart,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    update(change: (cart: Cart) => Cart) {
      cart = change(cart);
      save();
      emit();
    },
    /** Called once the page is in the browser; a cart saved earlier for that table wins. */
    attach(storageKey: string) {
      key = storageKey;
      const saved = load(storageKey);
      if (!saved) return save();
      cart = saved;
      emit();
    },
  };
}
