"use client";

import { useSyncExternalStore } from "react";

const never = () => () => {};

/** The address guests will scan. Unknown while rendering on the server. */
export function useOrigin(): string | null {
  return useSyncExternalStore(
    never,
    () => window.location.origin,
    () => null,
  );
}
