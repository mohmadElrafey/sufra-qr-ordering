import { keepOrderable, type Cart } from "@/domain/cart";
import * as z from "zod/mini";

const savedCart = z.array(
  z.object({
    itemId: z.string(),
    quantity: z.number(),
    choices: z.array(z.string()),
    note: z.string(),
  }),
);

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

  const load = (from: string): Cart | null => {
    try {
      const parsed = savedCart.safeParse(JSON.parse(localStorage.getItem(from) ?? "null"));
      return parsed.success ? keepOrderable(parsed.data) : null;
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
    /** Called once the demo has an id; a cart saved earlier for that table wins. */
    attach(storageKey: string) {
      key = storageKey;
      const saved = load(storageKey);
      if (!saved) return save();
      cart = saved;
      emit();
    },
  };
}
