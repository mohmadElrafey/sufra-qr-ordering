"use client";

import { useLive } from "@/client/live-context";
import { BellIcon, CheckIcon } from "@/components/ui/icons";
import { LanguageSwitch } from "@/components/ui/language-switch";
import { Plaque } from "@/components/ui/plaque";
import { useI18n } from "@/i18n/provider";
import type { Guest } from "./use-guest";

export function Masthead({ guest, standalone }: { guest: Guest; standalone: boolean }) {
  const { t, pick } = useI18n();
  const { content } = useLive();
  const Title = standalone ? "h1" : "h2";
  return (
    <header className="flex items-center gap-2.5 px-4 pb-1.5 pt-2.5">
      <Plaque number={guest.table} label={t.table(guest.table)} className="size-11 text-2xl" />
      <Title
        className={`min-w-0 flex-1 font-display leading-none text-tomato rtl:leading-[1.15] ${standalone ? "text-2xl" : "text-[1.7rem]"}`}
      >
        {pick(content.name)}
      </Title>
      {standalone && <LanguageSwitch className="px-1.5 text-sm" />}
      <WaiterButton guest={guest} />
    </header>
  );
}

function WaiterButton({ guest }: { guest: Guest }) {
  const { t } = useI18n();
  const { waiterCall } = guest;
  if (waiterCall) {
    return (
      <button
        type="button"
        onClick={() => guest.cancelCall(waiterCall.id)}
        aria-label={`${t.guest.waiterCalled}. ${t.guest.cancelCall}`}
        className="flex min-h-12 flex-col items-center justify-center rounded-lg bg-olive px-2 text-[0.8rem] font-semibold leading-tight text-white"
      >
        <CheckIcon />
        {t.guest.waiterCalled}
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={() => guest.call("waiter")}
      className="flex min-h-12 flex-col items-center justify-center rounded-lg px-2 text-[0.8rem] font-semibold leading-tight text-rim hover:bg-enamel-shade"
    >
      <BellIcon />
      {t.guest.callWaiter}
    </button>
  );
}
