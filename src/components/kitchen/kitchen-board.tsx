"use client";

import Link from "next/link";
import { useState } from "react";
import { OrderNumber } from "@/components/ui/order-number";
import { useLive } from "@/client/live-context";
import { CloseIcon, OpenIcon, PanIcon, SoundIcon, UndoIcon } from "@/components/ui/icons";
import { errorText } from "@/components/ui/error-text";
import { LanguageSwitch } from "@/components/ui/language-switch";
import { useI18n } from "@/i18n/provider";
import { Calls } from "./calls";
import { Rails } from "./rails";
import { ServedStrip } from "./served-strip";
import { SoldOutDialog } from "./sold-out-dialog";
import { useKitchen, type Kitchen } from "./use-kitchen";

/** The whole kitchen screen. Lays itself out by its own width, so it works as half a page or a full one. */
export function KitchenBoard(props: {
  /** Tickets from this table are stamped as the visitor's own. */
  ownTable?: number;
  standalone?: boolean;
}) {
  const kitchen = useKitchen();
  const { t, locale } = useI18n();
  const [choosingSoldOut, setChoosingSoldOut] = useState(false);

  return (
    <div className="brushed-steel @container flex h-full flex-col">
      <Toolbar
        kitchen={kitchen}
        standalone={props.standalone ?? false}
        onSoldOut={() => setChoosingSoldOut(true)}
      />
      {kitchen.error && (
        <p
          role="alert"
          className="mx-3 mb-2 flex items-center gap-2 rounded-md bg-tomato ps-3 font-semibold text-white @5xl:mx-5"
        >
          <span className="flex-1 py-2">{errorText(kitchen.error, t, locale)}</span>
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
      <Rails kitchen={kitchen} ownTable={props.ownTable} />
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

function Toolbar(props: { kitchen: Kitchen; standalone: boolean; onSoldOut: () => void }) {
  const { kitchen, standalone } = props;
  const { t } = useI18n();
  const { id } = useLive();
  const { lastMove, lastMoved } = kitchen;
  const soldOutCount = kitchen.restaurant.soldOut.length;
  const button =
    "flex min-h-11 items-center gap-1.5 rounded-md px-2 font-semibold hover:bg-steel-100 disabled:opacity-45 disabled:hover:bg-transparent";
  const Title = standalone ? "h1" : "h2";

  return (
    <div className="flex flex-wrap items-center gap-x-1 px-3 py-1.5 @max-lg:justify-between @5xl:px-5">
      <Title className="me-auto text-2xl font-extrabold @max-lg:sr-only">{t.kitchen.title}</Title>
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
        {soldOutCount > 0 && (
          <span className="tabular grid h-6 min-w-6 place-items-center rounded-sm bg-tomato px-1 text-sm font-bold text-white">
            {soldOutCount}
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
      {standalone ? (
        <LanguageSwitch />
      ) : (
        id && (
          <Link
            href={`/k/${id}`}
            target="_blank"
            prefetch={false}
            className={button}
            aria-label={t.kitchen.fullScreen}
            title={t.kitchen.fullScreen}
          >
            <OpenIcon />
          </Link>
        )
      )}
    </div>
  );
}
