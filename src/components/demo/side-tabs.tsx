"use client";

import { PanIcon, PhoneIcon } from "@/components/ui/icons";
import { useI18n } from "@/i18n/provider";
import type { Side } from "./use-side-signals";

export function SideTabs(props: {
  side: Side;
  unseen: Record<Side, boolean>;
  onShow: (side: Side) => void;
}) {
  const { t } = useI18n();
  const tabs = [
    { side: "guest", label: t.stage.guestTab, news: t.stage.updated, Icon: PhoneIcon },
    { side: "kitchen", label: t.stage.kitchenTab, news: t.stage.newTicket, Icon: PanIcon },
  ] as const;
  return (
    <div
      role="group"
      aria-label={t.stage.switchLabel}
      className="grid grid-cols-2 min-[75rem]:hidden"
    >
      {tabs.map(({ side, label, news, Icon }) => {
        const unseen = props.unseen[side];
        return (
          <button
            key={side}
            type="button"
            aria-pressed={props.side === side}
            onClick={() => props.onShow(side)}
            className={`flex min-h-12 items-center justify-center gap-2 whitespace-nowrap border-b-4 px-2 font-bold transition-colors ${
              props.side === side
                ? "border-tomato text-tomato"
                : unseen
                  ? "border-saffron bg-saffron text-ink"
                  : "border-transparent bg-enamel-shade text-ink-soft"
            }`}
          >
            <Icon className="size-5" />
            {label}
            {unseen && (
              <>
                <span aria-hidden="true" className="size-2.5 rounded-full bg-tomato" />
                <span className="text-sm font-semibold max-sm:sr-only">{news}</span>
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
