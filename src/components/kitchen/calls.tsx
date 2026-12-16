"use client";

import { useLive, useNow } from "@/client/live-context";
import { Plaque } from "@/components/ui/plaque";
import { totalsFor } from "@/domain/pricing";
import { openOrders } from "@/domain/restaurant";
import { formatElapsed } from "@/domain/tickets";
import { useI18n } from "@/i18n/provider";
import type { Kitchen } from "./use-kitchen";

/** Tables that want a person: they pressed the bell or asked to pay. */
export function Calls({ kitchen }: { kitchen: Kitchen }) {
  const { t, format } = useI18n();
  const now = useNow();
  const { vatPercent } = useLive().content;
  const { calls } = kitchen.restaurant;
  if (calls.length === 0) return null;
  return (
    <ul className="flex max-h-32 flex-wrap gap-2 overflow-y-auto px-3 pb-2 @5xl:px-5">
      {calls.map((call) => {
        const isBill = call.kind === "bill";
        const bill = totalsFor(
          openOrders(kitchen.restaurant, call.table).flatMap((o) => o.lines),
          vatPercent,
        );
        return (
          <li
            key={call.id}
            className="flex items-center gap-2.5 rounded-md bg-white py-1 pe-1 ps-1.5 shadow-docket"
          >
            <Plaque
              number={call.table}
              label={t.table(call.table)}
              className="h-8 min-w-8 px-1 text-lg"
            />
            <span className="leading-tight">
              <span className="block font-bold">
                {isBill ? t.kitchen.callBill : t.kitchen.callWaiter}
              </span>
              <span className="tabular block text-sm text-ink-soft">
                {isBill && `${format.amount(bill.total)} · `}
                {formatElapsed(now - call.at, t.longWait)}
              </span>
            </span>
            <button
              type="button"
              onClick={() => kitchen.closeCall(call.id)}
              className="on-dark min-h-9 rounded-md bg-olive px-3 font-bold text-white hover:brightness-110 pointer-coarse:min-h-11"
            >
              {isBill ? t.kitchen.callPaid : t.kitchen.callDone}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
