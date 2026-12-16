"use client";

import { errorText } from "@/components/ui/error-text";
import { useOptionText } from "@/components/order-line-text";
import { changeQuantity, lineKey, removeLine, roomFor } from "@/domain/cart";
import { getItem } from "@/domain/menu";
import { unitPrice } from "@/domain/pricing";
import { useI18n } from "@/i18n/provider";
import { SendButton } from "./cart-bar";
import { Sheet } from "./sheet";
import { Stepper } from "./stepper";
import { TotalsTable } from "./totals";
import type { Guest } from "./use-guest";

export function CartSheet(props: { guest: Guest; onSend: () => void; onClose: () => void }) {
  const { guest, onSend, onClose } = props;
  const { t, pick, format, locale } = useI18n();
  const optionText = useOptionText();
  const { cart, blocked, error } = guest;

  return (
    <Sheet
      label={t.guest.yourOrder}
      onClose={onClose}
      footer={
        <div className="space-y-2">
          {error && (
            <p role="alert" className="text-sm font-semibold text-tomato">
              {errorText(error, t, locale)}
            </p>
          )}
          {blocked.length > 0 ? (
            <button
              type="button"
              onClick={() => guest.updateCart((c) => c.filter((l) => !blocked.includes(l.itemId)))}
              className="min-h-12 w-full rounded-lg border-2 border-tomato px-4 text-lg font-bold text-tomato hover:bg-tomato-tint"
            >
              {t.guest.removeSoldOut}
            </button>
          ) : (
            <SendButton className="w-full" disabled={cart.length === 0} onClick={onSend} />
          )}
        </div>
      }
    >
      <h3 className="mb-2 pe-12 font-display text-3xl text-tomato">{t.guest.yourOrder}</h3>
      {cart.length === 0 ? (
        <p className="font-menu text-xl text-ink-soft">{t.guest.emptyCart}</p>
      ) : (
        <>
          <ul className="divide-y divide-line">
            {cart.map((line) => {
              const item = getItem(line.itemId);
              const key = lineKey(line);
              const gone = blocked.includes(line.itemId);
              const options = optionText(line);
              return (
                <li
                  key={key}
                  className={`py-3 ${gone ? "-mx-3 rounded-lg bg-tomato-tint px-3" : ""}`}
                >
                  <div className="flex items-baseline gap-1.5">
                    <span
                      className={`font-menu text-[1.45rem] font-bold leading-tight ${gone ? "line-through" : ""}`}
                    >
                      {pick(item.name)}
                    </span>
                    <span className="leader" />
                    <span className="tabular text-lg font-bold">
                      {format.figure(unitPrice(item, line.choices) * line.quantity)}
                    </span>
                  </div>
                  {options && (
                    <p className="font-menu text-lg leading-tight text-ink-soft">{options}</p>
                  )}
                  {line.note && (
                    <p dir="auto" className="font-menu text-lg leading-tight">
                      “{line.note}”
                    </p>
                  )}
                  {gone && <p className="font-semibold text-tomato">{t.guest.lineSoldOut}</p>}
                  <div className="mt-2 flex items-center justify-between">
                    <Stepper
                      name={pick(item.name)}
                      value={line.quantity}
                      canAdd={!gone && roomFor(cart, line) > 0}
                      canRemove
                      onChange={(by) => guest.updateCart((c) => changeQuantity(c, key, by))}
                    />
                    <button
                      type="button"
                      onClick={() => guest.updateCart((c) => removeLine(c, key))}
                      aria-label={t.guest.remove(pick(item.name))}
                      className="min-h-11 px-2 font-semibold text-tomato underline-offset-4 hover:underline"
                    >
                      {t.remove}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="mt-3">
            <TotalsTable totals={guest.totals} />
          </div>
        </>
      )}
    </Sheet>
  );
}
