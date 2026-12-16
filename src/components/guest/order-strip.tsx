"use client";

import type { Ref } from "react";
import { ForwardIcon } from "@/components/ui/icons";
import { OrderNumber } from "@/components/ui/order-number";
import { STATUSES, type Order, type Status } from "@/domain/orders";
import { useI18n } from "@/i18n/provider";

const LOOK: Record<Status, string> = {
  new: "bg-rim text-white",
  preparing: "bg-saffron text-ink",
  ready: "bg-olive text-white",
  served: "bg-enamel-shade text-ink",
};

const changedAt = (order: Order) => order.times[order.status] ?? order.times.new;

/** The order that changed last, always in view, so a guest never has to ask where the food is. */
export function OrderStrip({
  ref,
  orders,
  sending,
  onOpen,
}: {
  ref?: Ref<HTMLButtonElement>;
  orders: readonly Order[];
  sending: ReadonlySet<string>;
  onOpen: () => void;
}) {
  const { t } = useI18n();
  const [latest] = [...orders].sort((a, b) => changedAt(b) - changedAt(a));
  if (!latest) return null;
  const step = STATUSES.indexOf(latest.status);
  const text = sending.has(latest.id) ? t.guest.sending : t.guest.status[latest.status];

  return (
    <button
      ref={ref}
      type="button"
      onClick={onOpen}
      className={`block w-full px-4 pb-2.5 pt-2 text-start transition-colors duration-300 focus-visible:-outline-offset-4 focus-visible:outline-current ${LOOK[latest.status]}`}
    >
      <span className="flex items-center gap-2">
        <OrderNumber value={latest.number} className="text-lg font-extrabold" />
        <span role="status" className="flex-1 truncate font-semibold">
          {text}
        </span>
        <span className="sr-only">{t.guest.viewBill}</span>
        <ForwardIcon className="size-4" />
      </span>
      <span className="mt-1 grid grid-cols-4 gap-1" aria-hidden="true">
        {STATUSES.map((status, i) => (
          <span
            key={status}
            className={`h-1.5 rounded-full bg-current transition-opacity duration-500 ${i <= step ? "" : "opacity-25"}`}
          />
        ))}
      </span>
    </button>
  );
}
