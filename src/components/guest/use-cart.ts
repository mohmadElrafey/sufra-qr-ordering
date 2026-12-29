"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createCartStore } from "@/client/cart-store";
import type { Cart } from "@/domain/cart";

const EMPTY: Cart = [];

/** What the guest has chosen but not sent yet. It stays on this device, one cart per table. */
export function useCart(table: number) {
  const [store] = useState(() => createCartStore(EMPTY));
  useEffect(() => store.attach(`sufra.cart.${table}`), [store, table]);
  const cart = useSyncExternalStore(store.subscribe, store.get, store.get);
  return { cart, update: store.update };
}
