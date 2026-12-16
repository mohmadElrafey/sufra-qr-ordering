"use client";

import { useRef, useState } from "react";
import { newId } from "@/client/ids";
import { useLive, useLiveStore } from "@/client/live-context";
import { cartTotals, soldOutInCart, type Cart } from "@/domain/cart";
import { openOrders, type CallKind } from "@/domain/restaurant";
import type { ApiError } from "@/shared/protocol";
import { useCart } from "./use-cart";

export type Guest = ReturnType<typeof useGuest>;

/** Everything a guest at one table can see and do. */
export function useGuest(table: number, initialCart: Cart) {
  const store = useLiveStore();
  const { id, restaurant, sending } = useLive();
  const { cart, update } = useCart(id, table, initialCart);
  const [error, setError] = useState<ApiError | null>(null);
  // Kept until the order is accepted, so pressing send again after a failure repeats the same order.
  const attempt = useRef<{ cart: Cart; orderId: string } | null>(null);

  const orders = openOrders(restaurant, table);
  const callOf = (kind: CallKind) =>
    restaurant.calls.find((c) => c.table === table && c.kind === kind);

  async function send() {
    if (cart.length === 0) return;
    const submitted = cart;
    if (attempt.current?.cart !== submitted)
      attempt.current = { cart: submitted, orderId: newId() };
    const { orderId } = attempt.current;
    setError(null);

    const result = store.dispatch({ type: "placeOrder", orderId, table, lines: submitted });
    const accepted = store.getView().restaurant.orders.some((o) => o.id === orderId);
    if (accepted) update(() => []);

    const problem = await result;
    if (!problem) {
      attempt.current = null;
      return;
    }
    setError(problem);
    // Give the dishes back unless the guest has started a new order meanwhile.
    if (accepted) update((current) => (current.length === 0 ? submitted : current));
  }

  async function call(kind: CallKind) {
    setError(await store.dispatch({ type: "callStaff", callId: newId(), table, kind }));
  }

  async function cancelCall(callId: string) {
    setError(await store.dispatch({ type: "closeCall", callId }));
  }

  return {
    table,
    cart,
    totals: cartTotals(cart),
    soldOut: restaurant.soldOut,
    blocked: soldOutInCart(cart, restaurant.soldOut),
    orders,
    sending,
    waiterCall: callOf("waiter"),
    billCall: callOf("bill"),
    error,
    clearError: () => setError(null),
    updateCart(change: (cart: Cart) => Cart) {
      setError(null);
      update(change);
    },
    send,
    call,
    cancelCall,
  };
}
