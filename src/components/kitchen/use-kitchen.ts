"use client";

import { useState } from "react";
import { ringBell } from "@/client/bell";
import { newId } from "@/client/ids";
import { useLive, useLiveStore, useRestaurantEvents } from "@/client/live-context";
import { nextStatus, type Order } from "@/domain/orders";
import type { Command } from "@/domain/restaurant";
import { useI18n } from "@/i18n/provider";
import type { ApiError } from "@/shared/protocol";

export type Kitchen = ReturnType<typeof useKitchen>;

export function useKitchen() {
  const store = useLiveStore();
  const { restaurant } = useLive();
  const { t } = useI18n();
  const [error, setError] = useState<ApiError | null>(null);
  const [sound, setSound] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  useRestaurantEvents((events) => {
    const news = events.flatMap((e) => {
      if (e.type === "orderArrived") return [t.kitchen.arrived(e.order.number, e.order.table)];
      if (e.type === "callArrived") {
        const what = e.call.kind === "bill" ? t.kitchen.callBill : t.kitchen.callWaiter;
        return [t.kitchen.callArrived(e.call.table, what)];
      }
      return [];
    });
    const moved = events.flatMap((e) =>
      e.type === "orderMoved"
        ? [t.kitchen.movedTo(e.order.number, t.statusName[e.order.status])]
        : [],
    );
    if (news.length > 0 && sound) ringBell();
    if (news.length + moved.length > 0) setAnnouncement([...news, ...moved].join(". "));
  });

  const run = async (command: Command) => setError(await store.dispatch(command));
  const lastMove = restaurant.moves.at(-1);

  return {
    restaurant,
    error,
    clearError: () => setError(null),
    announcement,
    sound,
    toggleSound() {
      if (!sound) ringBell();
      setSound(!sound);
    },
    advance(order: Order) {
      const to = nextStatus(order.status);
      if (to) void run({ type: "moveOrder", moveId: newId(), orderId: order.id, to });
    },
    tick: (order: Order, line: number, done: boolean) =>
      void run({ type: "tickLine", orderId: order.id, line, done }),
    lastMove,
    lastMoved: restaurant.orders.find((o) => o.id === lastMove?.orderId),
    undo() {
      if (lastMove) void run({ type: "undoMove", moveId: lastMove.id });
    },
    closeCall: (callId: string) => void run({ type: "closeCall", callId }),
    setSoldOut: (itemId: string, soldOut: boolean) =>
      void run({ type: "setSoldOut", itemId, soldOut }),
  };
}
