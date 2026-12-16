"use client";

import { OrderNumber } from "@/components/ui/order-number";
import { ticketsIn } from "@/domain/tickets";
import { useI18n } from "@/i18n/provider";
import type { Kitchen } from "./use-kitchen";

const SHOWN = 10;

/** Stubs of finished tickets, newest first, like the spike next to the pass. */
export function ServedStrip({ kitchen }: { kitchen: Kitchen }) {
  const { t } = useI18n();
  const served = ticketsIn(kitchen.restaurant.orders, "served").sort(
    (a, b) => (b.times.served ?? 0) - (a.times.served ?? 0),
  );
  return (
    <div className="flex items-center gap-3 border-t border-steel-300 px-3 py-2 @5xl:px-5">
      <h3 className="whitespace-nowrap font-bold">
        {t.kitchen.servedRecently} <span className="tabular font-extrabold">{served.length}</span>
      </h3>
      <ul className="flex h-7 flex-1 flex-wrap gap-1.5 overflow-hidden">
        {served.slice(0, SHOWN).map((order) => (
          <li
            key={order.id}
            aria-label={t.kitchen.ticketLabel(order.number, order.table)}
            className="tabular h-7 whitespace-nowrap bg-paper/80 px-2 text-sm leading-7 text-ink-soft"
          >
            <OrderNumber value={order.number} />
          </li>
        ))}
      </ul>
    </div>
  );
}
