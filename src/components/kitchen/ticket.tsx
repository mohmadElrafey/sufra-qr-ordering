"use client";

import { useState } from "react";
import { OrderNumber } from "@/components/ui/order-number";
import { useNow } from "@/client/live-context";
import { useOptionText } from "@/components/order-line-text";
import { CheckIcon } from "@/components/ui/icons";
import { getItem } from "@/domain/menu";
import type { Order, OrderLine } from "@/domain/orders";
import { formatElapsed, urgency, waitingMs, type Urgency } from "@/domain/tickets";
import { useI18n } from "@/i18n/provider";
import type { Kitchen } from "./use-kitchen";

export type Arrival = "printed" | "moved" | undefined;

const HEAD: Record<Urgency, string> = {
  fine: "",
  soon: "bg-saffron",
  late: "bg-tomato text-white",
};

/**
 * A moved ticket can land below the visible part of its rail, and the button that moved it is gone
 * together with the keyboard focus. Bring the ticket into view and continue from its next button.
 */
function followTicket(ticket: HTMLElement, arrival: Arrival) {
  ticket.scrollIntoView({ block: "nearest", behavior: "smooth" });
  if (arrival === "moved" && document.activeElement === document.body) {
    ticket.querySelector("button")?.focus({ preventScroll: true });
  }
}

/** A paper docket. It feeds out from under the rail when it arrives. */
export function Ticket(props: { order: Order; arrival: Arrival; mine: boolean; kitchen: Kitchen }) {
  const { order, mine, kitchen } = props;
  const { t } = useI18n();
  // Hiding and showing the kitchen on a small screen would otherwise play the animation again.
  const [arrived, setArrived] = useState(false);
  const allDone = order.lines.every((l) => l.done);
  const { status } = order;

  return (
    <li
      className="ticket-slot"
      data-arrival={arrived ? undefined : props.arrival}
      onAnimationEnd={(event) => {
        setArrived(true);
        followTicket(event.currentTarget, props.arrival);
      }}
    >
      <div>
        <article
          aria-label={t.kitchen.ticketLabel(order.number, order.table)}
          className="mb-2.5 drop-shadow-[0_3px_3px_rgb(29_27_24/0.28)]"
        >
          <div className="torn-edge bg-paper pb-3.5">
            <TicketHead order={order} />
            {mine && (
              <p className="mx-2.5 mt-2 rounded-sm border-2 border-tomato py-0.5 text-center text-sm font-bold leading-tight text-tomato">
                {t.kitchen.yourOrder}
              </p>
            )}
            <ul className="px-2.5 py-1.5">
              {order.lines.map((line, i) => (
                <TicketLine
                  key={i}
                  line={line}
                  onTick={
                    status === "preparing" ? (done) => kitchen.tick(order, i, done) : undefined
                  }
                />
              ))}
            </ul>
            {status !== "served" && (
              <div className="px-2.5">
                <button
                  type="button"
                  onClick={() => kitchen.advance(order)}
                  className={`on-dark min-h-11 w-full rounded-md px-2 text-[1.05rem] font-bold text-white ${
                    status === "preparing" && allDone
                      ? "bg-olive hover:brightness-110"
                      : "bg-ink hover:bg-steel-700"
                  }`}
                >
                  {t.kitchen.advance[status]}
                </button>
              </div>
            )}
          </div>
        </article>
      </div>
    </li>
  );
}

function TicketHead({ order }: { order: Order }) {
  const { t } = useI18n();
  const now = useNow();
  const level = urgency(order, now);
  return (
    <header
      className={`flex items-end justify-between gap-2 border-b-2 border-dashed border-ink/60 px-2.5 pb-1 pt-1.5 ${HEAD[level]}`}
    >
      <h4 className="leading-none">
        <span className="block text-sm font-semibold">{t.tableWord}</span>
        <span className="tabular block text-[3.4rem] font-extrabold leading-[0.95] @5xl:text-[4.5rem]">
          {order.table}
        </span>
      </h4>
      <p className="pb-1 text-end leading-tight">
        <span className="block text-sm font-semibold">
          {level === "fine"
            ? null
            : level === "late"
              ? `${t.kitchen.late} · `
              : `${t.kitchen.soon} · `}
          <OrderNumber value={order.number} />
        </span>
        <span className="sr-only">{t.kitchen.waiting}</span>
        <span className="tabular block text-3xl font-bold leading-none @5xl:text-[2.6rem]">
          {formatElapsed(waitingMs(order, now), t.longWait)}
        </span>
      </p>
    </header>
  );
}

function TicketLine({ line, onTick }: { line: OrderLine; onTick?: (done: boolean) => void }) {
  const { t, pick } = useI18n();
  const optionText = useOptionText();
  const name = pick(getItem(line.itemId).name);
  const options = optionText(line);

  const body = (
    <span className={`min-w-0 flex-1 ${line.done && onTick ? "opacity-50" : ""}`}>
      <span
        className={`flex gap-1.5 text-[1.2rem] font-bold leading-tight @5xl:text-[1.5rem] ${line.done && onTick ? "line-through" : ""}`}
      >
        <span className="tabular min-w-4">{line.quantity}</span>
        <span>{name}</span>
      </span>
      {options && (
        <span className="block ps-[1.4rem] text-[0.95rem] leading-tight @5xl:text-lg">
          {options}
        </span>
      )}
      {line.note && (
        <span
          dir="auto"
          className="ms-[1.4rem] mt-1 inline-block break-words bg-ink px-1.5 text-[0.95rem] font-semibold leading-snug text-white @5xl:text-lg"
        >
          {line.note}
        </span>
      )}
    </span>
  );

  if (!onTick) return <li className="py-1">{body}</li>;
  return (
    <li>
      <label className="flex gap-2 py-1 has-focus-visible:outline-2 has-focus-visible:outline-rim pointer-coarse:min-h-11 pointer-coarse:py-2">
        {body}
        <input
          type="checkbox"
          checked={line.done}
          onChange={(event) => onTick(event.target.checked)}
          aria-label={t.kitchen.tick(name)}
          className="peer sr-only"
        />
        <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-sm border-2 border-ink text-transparent peer-checked:bg-olive peer-checked:text-white">
          <CheckIcon className="size-4" />
        </span>
      </label>
    </li>
  );
}
