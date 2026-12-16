"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createCartStore } from "@/client/cart-store";
import type { Cart } from "@/domain/cart";

export function useCart(demoId: string | null, table: number, initial: Cart) {
  const [store] = useState(() => createCartStore(initial));
  useEffect(() => {
    if (demoId) store.attach(`sufra.cart.${demoId}.${table}`);
  }, [store, demoId, table]);
  const cart = useSyncExternalStore(store.subscribe, store.get, store.get);
  return { cart, update: store.update };
}
