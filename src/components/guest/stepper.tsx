"use client";

import { MinusIcon, PlusIcon } from "@/components/ui/icons";
import { useI18n } from "@/i18n/provider";

export function Stepper(props: {
  value: number;
  onChange: (by: 1 | -1) => void;
  canAdd: boolean;
  canRemove: boolean;
  name: string;
}) {
  const { t } = useI18n();
  const button =
    "grid size-11 place-items-center rounded-lg hover:bg-enamel-shade disabled:opacity-35";
  return (
    <div
      role="group"
      aria-label={`${t.guest.quantity}: ${props.name}`}
      className="inline-flex items-center rounded-lg border border-steel-300 bg-white"
    >
      <button
        type="button"
        className={button}
        disabled={!props.canRemove}
        aria-label={t.guest.fewer}
        onClick={() => props.onChange(-1)}
      >
        <MinusIcon />
      </button>
      <span className="tabular min-w-7 text-center text-lg font-bold" aria-live="polite">
        {props.value}
      </span>
      <button
        type="button"
        className={button}
        disabled={!props.canAdd}
        aria-label={t.guest.more}
        onClick={() => props.onChange(1)}
      >
        <PlusIcon />
      </button>
    </div>
  );
}
