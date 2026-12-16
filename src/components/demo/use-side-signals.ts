"use client";

import { useEffect, useState } from "react";
import { useLive, useRestaurantEvents } from "@/client/live-context";
import type { RestaurantEvent } from "@/domain/events";
import type { Order } from "@/domain/orders";

export type Side = "guest" | "kitchen";

/** The visitor's own order just showed up on the side they are not looking at. */
export type Notice = { on: Side; order: Order };

const NOTICE_MS = 6_000;

const concernsKitchen = (e: RestaurantEvent) =>
  e.type === "orderArrived" || e.type === "callArrived";
const concernsGuest = (e: RestaurantEvent, table: number) =>
  e.type === "stockChanged" ||
  (e.type === "orderMoved" && e.order.table === table) ||
  (e.type === "billPaid" && e.table === table);

function noticeFrom(events: RestaurantEvent[], side: Side, table: number): Notice | null {
  for (const event of events) {
    if (event.type !== "orderArrived" && event.type !== "orderMoved") continue;
    if (event.order.table !== table) continue;
    if (event.type === "orderArrived" && side === "guest")
      return { on: "kitchen", order: event.order };
    if (event.type === "orderMoved" && side === "kitchen")
      return { on: "guest", order: event.order };
  }
  return null;
}

/** On small screens only one side shows. This remembers what happened on the other one. */
export function useSideSignals() {
  const { visitorTable } = useLive().restaurant;
  const [side, setSide] = useState<Side>("guest");
  const [unseen, setUnseen] = useState<Record<Side, boolean>>({ guest: false, kitchen: false });
  const [notice, setNotice] = useState<Notice | null>(null);

  useRestaurantEvents((events) => {
    setUnseen((now) => ({
      guest:
        now.guest || (side === "kitchen" && events.some((e) => concernsGuest(e, visitorTable))),
      kitchen: now.kitchen || (side === "guest" && events.some(concernsKitchen)),
    }));
    const next = noticeFrom(events, side, visitorTable);
    if (next) setNotice(next);
  });

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  return {
    side,
    unseen,
    notice,
    show(next: Side) {
      setSide(next);
      setUnseen((now) => ({ ...now, [next]: false }));
      setNotice(null);
    },
  };
}
