"use client";

import Link from "next/link";
import { SignOutButton } from "@/components/staff/sign-out-button";
import { useState } from "react";
import { OrderNumber } from "@/components/ui/order-number";
import { useLive } from "@/client/live-context";
import { CloseIcon, PanIcon, SoundIcon, UndoIcon } from "@/components/ui/icons";
import { useErrorText } from "@/components/ui/error-text";
import { LanguageSwitch } from "@/components/ui/language-switch";
import { useI18n } from "@/i18n/provider";
import { Calls } from "./calls";
import { Rails } from "./rails";
import { ServedStrip } from "./served-strip";
import { SoldOutDialog } from "./sold-out-dialog";
import { useKitchen, type Kitchen } from "./use-kitchen";

/** The whole kitchen screen, for the staff only. Lays itself out by its own width. */
export function KitchenBoard() {
  const kitchen = useKitchen();
  const { t } = useI18n();
  const errorText = useErrorText();
  const [choosingSoldOut, setChoosingSoldOut] = useState(false);

  return (
    <div className="brushed-steel @container flex h-full flex-col">
      <Toolbar kitchen={kitchen} onSoldOut={() => setChoosingSoldOut(true)} />
      {kitchen.error && (
        <p
          role="alert"
          className="mx-3 mb-2 flex items-center gap-2 rounded-md bg-tomato ps-3 font-semibold text-white @5xl:mx-5"
        >
          <span className="flex-1 py-2">{errorText(kitchen.error)}</span>
          <button
            type="button"
            onClick={kitchen.clearError}
            aria-label={t.close}
            className="on-dark grid size-11 place-items-center"
          >
            <CloseIcon />
          </button>
        </p>
      )}
      <Calls kitchen={kitchen} />
      <Rails kitchen={kitchen} />
      <ServedStrip kitchen={kitchen} />
      <p aria-live="polite" className="sr-only">
        {kitchen.announcement}
      </p>
      {choosingSoldOut && (
        <SoldOutDialog kitchen={kitchen} onClose={() => setChoosingSoldOut(false)} />
      )}
    </div>
  );
}

function Toolbar(props: { kitchen: Kitchen; onSoldOut: () => void }) {
  const { kitchen } = props;
  const { t } = useI18n();
  const { soldOut } = useLive();
  const { lastMove, lastMoved } = kitchen;
  const button =
    "flex min-h-11 items-center gap-1.5 rounded-md px-2 font-semibold hover:bg-steel-100 disabled:opacity-45 disabled:hover:bg-transparent";

  return (
    <div className="flex flex-wrap items-center gap-x-1 px-3 py-1.5 @max-lg:justify-between @5xl:px-5">
      <h1 className="me-auto text-2xl font-extrabold @max-lg:sr-only">{t.kitchen.title}</h1>
      <button
        type="button"
        className={button}
        disabled={!lastMove}
        onClick={kitchen.undo}
        aria-label={
          lastMove && lastMoved
            ? t.kitchen.undoLabel(lastMoved.number, t.statusName[lastMove.from])
            : t.kitchen.nothingToUndo
        }
      >
        <UndoIcon />
        {t.kitchen.undo}
        {lastMoved && <OrderNumber value={lastMoved.number} />}
      </button>
      <button type="button" className={button} onClick={props.onSoldOut}>
        <PanIcon />
        {t.kitchen.soldOut}
        {soldOut.length > 0 && (
          <span className="tabular grid h-6 min-w-6 place-items-center rounded-sm bg-tomato px-1 text-sm font-bold text-white">
            {soldOut.length}
          </span>
        )}
      </button>
      <button
        type="button"
        className={button}
        aria-pressed={kitchen.sound}
        aria-label={t.kitchen.sound}
        title={kitchen.sound ? t.kitchen.soundOn : t.kitchen.soundOff}
        onClick={kitchen.toggleSound}
      >
        <SoundIcon on={kitchen.sound} />
      </button>
      <Link href="/m" prefetch={false} className={button}>
        {t.owner.title}
      </Link>
      <LanguageSwitch />
      <SignOutButton className={button} />
    </div>
  );
}
