"use client";

import { useErrorText } from "@/components/ui/error-text";
import { useOptionText } from "@/components/order-line-text";
import { useLive } from "@/client/live-context";
import { changeQuantity, lineKey, lineUnitPrice, removeLine, roomFor } from "@/domain/cart";
import { chosenOptions, findItem } from "@/domain/menu";
import { useI18n } from "@/i18n/provider";
import { SendButton } from "./cart-bar";
import { Sheet } from "./sheet";
import { Stepper } from "./stepper";
import { TotalsTable } from "./totals";
import type { Guest } from "./use-guest";

export function CartSheet(props: { guest: Guest; onSend: () => void; onClose: () => void }) {
  const { guest, onSend, onClose } = props;
  const { t, format } = useI18n();
  const { menu } = useLive().content;
  const optionText = useOptionText();
  const errorText = useErrorText();
  const { cart, problems, error } = guest;
  const explain = {
    sold_out: t.guest.lineSoldOut,
    off_menu: t.guest.lineOffMenu,
    changed: t.guest.lineChanged,
  };

  return (
    <Sheet
      label={t.guest.yourOrder}
      onClose={onClose}
      footer={
        <div className="space-y-2">
          {error && (
            <p role="alert" className="text-sm font-semibold text-tomato">
              {errorText(error)}
            </p>
          )}
          {problems.size > 0 ? (
            <button
              type="button"
              onClick={() => guest.updateCart((c) => c.filter((l) => !problems.has(lineKey(l))))}
              className="min-h-12 w-full rounded-lg border-2 border-tomato px-4 text-lg font-bold text-tomato hover:bg-tomato-tint"
            >
              {t.guest.removeBlocked}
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
              const item = findItem(menu, line.itemId);
              const key = lineKey(line);
              const name = guest.nameOf(line);
              const problem = problems.get(key);
              const price = lineUnitPrice(line, menu);
              const options =
                item && optionText(chosenOptions(item, line.choices).map((c) => c.name));
              return (
                <li
                  key={key}
                  className={`py-3 ${problem ? "-mx-3 rounded-lg bg-tomato-tint px-3" : ""}`}
                >
                  <div className="flex items-baseline gap-1.5">
                    <span
                      className={`font-menu text-[1.45rem] font-bold leading-tight ${problem ? "line-through" : ""}`}
                    >
                      {name}
                    </span>
                    <span className="leader" />
                    {price !== null && (
                      <span className="tabular text-lg font-bold">
                        {format.figure(price * line.quantity)}
                      </span>
                    )}
                  </div>
                  {options && (
                    <p className="font-menu text-lg leading-tight text-ink-soft">{options}</p>
                  )}
                  {line.note && (
                    <p dir="auto" className="font-menu text-lg leading-tight">
                      “{line.note}”
                    </p>
                  )}
                  {problem && <p className="font-semibold text-tomato">{explain[problem]}</p>}
                  <div className="mt-2 flex items-center justify-between">
                    <Stepper
                      name={name}
                      value={line.quantity}
                      canAdd={!problem && roomFor(cart, line) > 0}
                      canRemove
                      onChange={(by) => guest.updateCart((c) => changeQuantity(c, key, by))}
                    />
                    <button
                      type="button"
                      onClick={() => guest.updateCart((c) => removeLine(c, key))}
                      aria-label={t.guest.remove(name)}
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
