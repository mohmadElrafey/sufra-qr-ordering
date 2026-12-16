"use client";

import { ForwardIcon } from "@/components/ui/icons";
import { useErrorText } from "@/components/ui/error-text";
import { useLive } from "@/client/live-context";
import { countItems, lineKey, type LineProblem } from "@/domain/cart";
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

/** Names every dish that keeps the order from being sent, with the reason. */
function useProblemText({ cart, problems, nameOf }: Guest): string {
  const { t, locale } = useI18n();
  const list = new Intl.ListFormat(locale, { type: "conjunction" });
  const say: Record<LineProblem, (names: string) => string> = {
    sold_out: t.soldOutError,
    off_menu: t.guest.offMenuError,
    changed: t.guest.changedError,
  };
  return (Object.keys(say) as LineProblem[])
    .flatMap((problem) => {
      const lines = cart.filter((line) => problems.get(lineKey(line)) === problem);
      return lines.length > 0 ? [say[problem](list.format(new Set(lines.map(nameOf))))] : [];
    })
    .join(" ");
}

/** Always at the bottom of the screen: what is about to be sent, or else what has been ordered so far. */
export function CartBar(props: {
  guest: Guest;
  onSend: () => void;
  onOpenCart: () => void;
  onOpenBill: () => void;
}) {
  const { t, pick, format } = useI18n();
  const { vatPercent } = useLive().content;
  const errorText = useErrorText();
  const problemText = useProblemText(props.guest);
  const { cart, totals, orders, error, nameOf } = props.guest;
  const names = cart.map((l) => `${l.quantity} ${nameOf(l)}`);

  return (
    <div className="border-t-2 border-ink bg-white">
      {problemText ? (
        <p role="alert" className="bg-tomato-tint px-4 py-2 text-sm font-semibold text-tomato-deep">
          {problemText}
        </p>
      ) : (
        error && (
          <p
            role="alert"
            className="bg-tomato-tint px-4 py-2 text-sm font-semibold text-tomato-deep"
          >
            {errorText(error)}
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
          {problemText ? (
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
            {format.amount(
              totalsFor(
                orders.flatMap((o) => o.lines),
                vatPercent,
              ).total,
            )}
          </span>
          <ForwardIcon />
        </button>
      ) : (
        <p className="flex min-h-16 items-center px-4 text-ink-soft">{t.guest.emptyCart}</p>
      )}
    </div>
  );
}
