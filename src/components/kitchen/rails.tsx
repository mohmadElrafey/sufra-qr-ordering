"use client";

import { useState } from "react";
import { useLive } from "@/client/live-context";
import type { Order, Status } from "@/domain/orders";
import { ticketsIn } from "@/domain/tickets";
import { useI18n } from "@/i18n/provider";
import { Ticket, type Arrival } from "./ticket";
import type { Kitchen } from "./use-kitchen";

const RAILS = ["new", "preparing", "ready"] as const satisfies Status[];
type RailStatus = (typeof RAILS)[number];

const place = (order: Order) => `${order.id}:${order.status}`;

/** Three rails side by side; on a narrow screen one at a time, chosen with the buttons on top. */
export function Rails({ kitchen, ownTable }: { kitchen: Kitchen; ownTable?: number }) {
  const { t } = useI18n();
  const { orders } = useLive().restaurant;
  const [shown, setShown] = useState<RailStatus>("new");
  // Tickets that were already hanging when the screen opened do not play their arrival.
  const [initial] = useState(() => new Set(orders.map(place)));

  const arrivalOf = (order: Order): Arrival => {
    if (initial.has(place(order))) return undefined;
    return order.status === "new" ? "printed" : "moved";
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div role="group" aria-label={t.kitchen.rails} className="flex gap-1 px-3 pb-2 @xl:hidden">
        {RAILS.map((status) => (
          <button
            key={status}
            type="button"
            aria-pressed={shown === status}
            onClick={() => setShown(status)}
            className="min-h-11 flex-1 rounded-md bg-steel-100 px-1 font-semibold aria-pressed:bg-ink aria-pressed:text-white"
          >
            {t.statusName[status]}{" "}
            <span className="tabular font-extrabold">{ticketsIn(orders, status).length}</span>
          </button>
        ))}
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 px-3 @xl:grid-cols-3 @5xl:gap-5 @5xl:px-5">
        {RAILS.map((status) => {
          const tickets = ticketsIn(orders, status);
          return (
            <section
              key={status}
              aria-label={t.statusName[status]}
              className={`min-h-0 flex-col ${shown === status ? "flex" : "hidden @xl:flex"}`}
            >
              <h3 className="rail relative z-10 flex items-center justify-between rounded-sm px-3 text-lg font-bold text-ink @max-xl:h-4 @xl:py-0.5">
                {/* On a narrow screen the buttons above already say this. */}
                <span className="@max-xl:sr-only">{t.statusName[status]}</span>
                <span className="tabular text-xl font-extrabold @max-xl:sr-only">
                  {tickets.length}
                </span>
              </h3>
              <ul className="-mt-1 min-h-0 flex-1 overflow-y-auto overscroll-contain px-1.5 pb-3">
                {tickets.map((order) => (
                  <Ticket
                    key={order.id}
                    order={order}
                    arrival={arrivalOf(order)}
                    mine={order.table === ownTable}
                    kitchen={kitchen}
                  />
                ))}
                {tickets.length === 0 && (
                  <li className="px-2 pt-6 text-center font-semibold text-steel-700">
                    {t.kitchen.emptyRail[status]}
                  </li>
                )}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
