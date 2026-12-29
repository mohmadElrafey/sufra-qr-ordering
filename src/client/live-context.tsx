"use client";

import {
  createContext,
  useContext,
  useEffect,
  useEffectEvent,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { eventsBetween, type RestaurantEvent } from "@/domain/events";
import type { FullSnapshot, Side } from "@/shared/protocol";
import { createRestaurantApi } from "./api";
import { createLiveStore, type LiveStore } from "./live-store";

const LiveContext = createContext<LiveStore | null>(null);

export function LiveProvider(props: {
  /** A guest's screen only ever receives that guest's own orders. */
  side: Side;
  snapshot: FullSnapshot;
  children: ReactNode;
}) {
  const { side, snapshot, children } = props;
  const [store] = useState(() => createLiveStore({ snapshot, api: createRestaurantApi(side) }));
  useEffect(() => store.start(), [store]);
  return <LiveContext value={store}>{children}</LiveContext>;
}

export function useLiveStore(): LiveStore {
  const store = useContext(LiveContext);
  if (!store) throw new Error("useLiveStore needs a LiveProvider");
  return store;
}

export function useLive() {
  const store = useLiveStore();
  return useSyncExternalStore(store.subscribe, store.getView, store.getView);
}

/** The shared restaurant clock, ticking once a second. */
export function useNow(): number {
  const store = useLiveStore();
  return useSyncExternalStore(store.subscribeClock, store.getClock, store.getClock);
}

/**
 * Calls back with what changed in the restaurant, including this device's own actions.
 * Runs from the store's notification, not from rendering, so handlers may set state or play a sound.
 */
export function useRestaurantEvents(handler: (events: RestaurantEvent[]) => void) {
  const store = useLiveStore();
  const onEvents = useEffectEvent(handler);
  useEffect(() => {
    let previous = store.getView();
    return store.subscribe(() => {
      const next = store.getView();
      const events = eventsBetween(previous.restaurant, next.restaurant);
      previous = next;
      if (events.length > 0) onEvents(events);
    });
  }, [store]);
}
