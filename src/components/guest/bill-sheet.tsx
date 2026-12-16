"use client";

import { useLive } from "@/client/live-context";
import { OrderNumber } from "@/components/ui/order-number";
import { useOptionText } from "@/components/order-line-text";
import { CheckIcon } from "@/components/ui/icons";
import { useErrorText } from "@/components/ui/error-text";
import { totalsFor } from "@/domain/pricing";
import { useI18n } from "@/i18n/provider";
import { Sheet } from "./sheet";
import { TotalsTable } from "./totals";
import type { Guest } from "./use-guest";

export function BillSheet({ guest, onClose }: { guest: Guest; onClose: () => void }) {
  const { t, pick, format } = useI18n();
  const { vatPercent } = useLive().content;
  const errorText = useErrorText();
  const optionText = useOptionText();
  const { orders, billCall, sending, error } = guest;

  return (
    <Sheet
      label={t.guest.billTitle}
      onClose={onClose}
      footer={
        orders.length > 0 && (
          <div className="space-y-2">
            {error && (
              <p role="alert" className="text-sm font-semibold text-tomato">
                {errorText(error)}
              </p>
            )}
            {billCall ? (
              <p
                role="status"
                className="flex min-h-12 items-center justify-center gap-2 text-lg font-bold text-olive"
              >
                <CheckIcon /> {t.guest.billAsked}
              </p>
            ) : (
              <button
                type="button"
                onClick={() => guest.call("bill")}
                className="on-dark min-h-12 w-full rounded-lg bg-rim text-lg font-bold text-white hover:brightness-125"
              >
                {t.guest.askBill}
              </button>
            )}
          </div>
        )
      }
    >
      <h3 className="pe-12 font-display text-3xl text-tomato">{t.guest.billTitle}</h3>
      {orders.length === 0 && (
        <p className="mt-2 font-menu text-xl text-ink-soft">{t.guest.noOrders}</p>
      )}
      {orders.map((order) => (
        <section key={order.id} className="mt-4">
          <h4 className="flex items-baseline justify-between gap-3 border-b-2 border-rim pb-0.5">
            <OrderNumber value={order.number} className="font-bold" />
            <span className="text-sm font-semibold text-ink-soft">
              {sending.has(order.id) ? t.guest.sending : t.guest.status[order.status]}
            </span>
          </h4>
          <ul>
            {order.lines.map((line, i) => (
              <li key={i} className="border-b border-line py-1.5 font-menu text-xl leading-tight">
                <span className="flex items-baseline gap-1.5">
                  <span>
                    <span className="tabular">{line.quantity}</span> {pick(line.name)}
                  </span>
                  <span className="leader" />
                  <span className="tabular font-ui text-base font-semibold">
                    {format.figure(line.unitPrice * line.quantity)}
                  </span>
                </span>
                <span className="block text-lg leading-tight text-ink-soft">
                  {optionText(line.options)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {orders.length > 0 && (
        <div className="mt-5">
          <TotalsTable
            totals={totalsFor(
              orders.flatMap((o) => o.lines),
              vatPercent,
            )}
          />
        </div>
      )}
    </Sheet>
  );
}
