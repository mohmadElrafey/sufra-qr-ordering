"use client";

import { ForwardIcon } from "@/components/ui/icons";
import { errorText } from "@/components/ui/error-text";
import { countItems } from "@/domain/cart";
import { getItem } from "@/domain/menu";
import { totalsFor } from "@/domain/pricing";
import { useI18n } from "@/i18n/provider";
import type { Guest } from "./use-guest";

export function SendButton(props: { onClick: () => void; disabled?: boolean; className?: string }) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      onClick={props.onClick}
      disabled={props.disabled}
      className={`on-dark min-h-13 rounded-lg bg-tomato px-5 text-lg font-bold text-white hover:bg-tomato-deep disabled:bg-steel-500 ${props.className ?? ""}`}
    >
      {t.guest.send}
    </button>
  );
}

/** Always at the bottom of the screen: what is about to be sent, or else what has been ordered so far. */
export function CartBar(props: {
  guest: Guest;
  onSend: () => void;
  onOpenCart: () => void;
  onOpenBill: () => void;
}) {
  const { t, pick, format, locale } = useI18n();
  const { cart, totals, blocked, orders, error } = props.guest;
  const names = cart.map((l) => `${l.quantity} ${pick(getItem(l.itemId).name)}`);

  return (
    <div className="border-t-2 border-ink bg-white">
      {blocked.length > 0 ? (
        <p role="alert" className="bg-tomato-tint px-4 py-2 text-sm font-semibold text-tomato-deep">
          {errorText({ code: "sold_out", itemIds: blocked }, t, locale)}
        </p>
      ) : (
        error && (
          <p
            role="alert"
            className="bg-tomato-tint px-4 py-2 text-sm font-semibold text-tomato-deep"
          >
            {errorText(error, t, locale)}
          </p>
        )
      )}
      {cart.length > 0 ? (
        <div className="flex items-center gap-2 p-3">
          <button
            type="button"
            onClick={props.onOpenCart}
            className="min-h-13 min-w-0 flex-1 rounded-lg px-1 text-start hover:bg-enamel-shade"
          >
            <span className="sr-only">{t.guest.reviewOrder}. </span>
            <span className="flex items-center gap-1 font-bold">
              <span className="tabular">{format.amount(totals.total)}</span>
              <ForwardIcon className="size-4" />
            </span>
            <span className="block truncate text-sm text-ink-soft">
              <span className="sr-only">{t.items(countItems(cart))}: </span>
              {names.join(pick({ en: ", ", ar: "، " }))}
            </span>
          </button>
          {blocked.length > 0 ? (
            <button
              type="button"
              onClick={props.onOpenCart}
              className="min-h-13 rounded-lg border-2 border-tomato px-4 font-bold text-tomato hover:bg-tomato-tint"
            >
              {t.guest.reviewOrder}
            </button>
          ) : (
            <SendButton onClick={props.onSend} />
          )}
        </div>
      ) : orders.length > 0 ? (
        <button
          type="button"
          onClick={props.onOpenBill}
          className="flex min-h-16 w-full items-center gap-2 px-4 text-start hover:bg-enamel-shade"
        >
          <span className="flex-1">
            <span className="block font-bold">{t.guest.viewBill}</span>
            <span className="block text-sm text-ink-soft">{t.guest.rounds(orders.length)}</span>
          </span>
          <span className="tabular text-lg font-bold">
            {format.amount(totalsFor(orders.flatMap((o) => o.lines)).total)}
          </span>
          <ForwardIcon />
        </button>
      ) : (
        <p className="flex min-h-16 items-center px-4 text-ink-soft">{t.guest.emptyCart}</p>
      )}
    </div>
  );
}
