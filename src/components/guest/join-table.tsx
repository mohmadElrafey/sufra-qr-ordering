"use client";

import { useEffect } from "react";
import { useLiveStore } from "@/client/live-context";

/** Tells the home page that a second device has sat down, so it can confirm the scan worked. */
export function JoinTable({ table }: { table: number }) {
  const store = useLiveStore();
  useEffect(() => {
    if (store.getView().restaurant.phoneJoinedAt === null) {
      void store.dispatch({ type: "joinTable", table });
    }
  }, [store, table]);
  return null;
}
