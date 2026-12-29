"use client";

import { useRef, useState } from "react";
import { newId } from "@/client/ids";
import { useLive, useLiveStore } from "@/client/live-context";
import {
  cartTotals,
  lineKey,
  lineProblem,
  lineUnitPrice,
  type Cart,
  type CartLine,
} from "@/domain/cart";
import { findItem } from "@/domain/menu";
import { openOrders, type CallKind } from "@/domain/restaurant";
import { useI18n } from "@/i18n/provider";
import type { ApiError } from "@/shared/protocol";
import { useCart } from "./use-cart";

export type Guest = ReturnType<typeof useGuest>;

/** Everything one guest can see and do: their own cart, orders and calls, at the table they sit at. */
export function useGuest(guestId: string, table: number) {
  const store = useLiveStore();
  const { t, pick } = useI18n();
  const { restaurant, content, soldOut, sending } = useLive();
  const { menu } = content;
  const { cart, update } = useCart(table);
  const [error, setError] = useState<ApiError | null>(null);
  // Kept until the order is accepted, so pressing send again after a failure repeats the same order.
  const attempt = useRef<{ cart: Cart; orderId: string } | null>(null);

  // The owner can change the menu while something is in the cart. Its new prices need a word.
  const [pricedBy, setPricedBy] = useState(menu);
  if (pricedBy !== menu) {
    setPricedBy(menu);
    const changed = cart.some((line) => {
      const [before, now] = [lineUnitPrice(line, pricedBy), lineUnitPrice(line, menu)];
      return before !== null && now !== null && before !== now;
    });
    if (changed) setError({ code: "prices_changed" });
  }

  const totals = cartTotals(cart, content);
  const problems = new Map(
    cart.flatMap((line) => {
      const problem = lineProblem(line, menu, soldOut);
      return problem ? [[lineKey(line), problem] as const] : [];
    }),
  );

  const orders = openOrders(restaurant, guestId);
  const callOf = (kind: CallKind) =>
    restaurant.calls.find((c) => c.guest === guestId && c.kind === kind);

  async function send() {
    if (cart.length === 0) return;
    const submitted = cart;
    if (attempt.current?.cart !== submitted)
      attempt.current = { cart: submitted, orderId: newId() };
    const { orderId } = attempt.current;
    setError(null);

    const result = store.dispatch({
      type: "placeOrder",
      orderId,
      guest: guestId,
      table,
      lines: submitted,
      expected: totals.subtotal,
    });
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
    setError(
      await store.dispatch({ type: "callStaff", callId: newId(), guest: guestId, table, kind }),
    );
  }

  async function cancelCall(callId: string) {
    setError(await store.dispatch({ type: "cancelCall", callId, guest: guestId }));
  }

  return {
    table,
    cart,
    totals,
    soldOut,
    /** The lines that keep the order from being sent, by line key. */
    problems,
    nameOf(line: CartLine): string {
      const name = findItem(menu, line.itemId)?.name ?? line.name;
      return name ? pick(name) : t.guest.formerDish;
    },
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
