"use client";

import Link from "next/link";
import { useState } from "react";
import { useLive, useLiveStore } from "@/client/live-context";
import { Dialog } from "@/components/ui/dialog";
import { MoreIcon } from "@/components/ui/icons";
import { LanguageSwitch } from "@/components/ui/language-switch";
import { useI18n } from "@/i18n/provider";
import { InviteButton } from "./invite";

const ITEM =
  "flex min-h-11 items-center rounded-lg px-2 font-semibold hover:bg-enamel-shade disabled:opacity-50";

export function DemoHeader() {
  const { t, locale } = useI18n();
  const [more, setMore] = useState(false);

  return (
    <header className="flex flex-wrap items-center gap-x-4 bg-enamel px-4 py-1 sm:px-6">
      <p className="flex items-baseline gap-2 font-display text-[1.75rem] leading-none text-tomato rtl:pt-1.5 rtl:text-2xl">
        {t.app.name}
        <span
          lang={locale === "en" ? "ar" : "en"}
          aria-hidden="true"
          className="hidden text-xl text-rim sm:inline"
        >
          {locale === "en" ? "سفرة" : "Sufra"}
        </span>
      </p>
      <h1 className="order-last w-full pb-1.5 text-sm font-semibold leading-tight text-ink-soft lg:order-none lg:w-auto lg:flex-1 lg:pb-0 lg:text-lg lg:text-ink">
        {t.app.line}
      </h1>
      <div className="ms-auto flex items-center max-sm:-me-2">
        <InviteButton className="flex min-[75rem]:hidden" />
        <div className="hidden items-center sm:flex">
          <DemoActions />
        </div>
        <LanguageSwitch className="max-sm:px-2" />
        <button
          type="button"
          onClick={() => setMore(true)}
          aria-label={t.app.more}
          className="grid size-11 place-items-center rounded-lg hover:bg-enamel-shade sm:hidden"
        >
          <MoreIcon />
        </button>
      </div>
      {more && (
        <Dialog title={t.app.more} onClose={() => setMore(false)} className="max-w-sm">
          <div className="flex flex-col p-3 text-lg">
            <DemoActions onDone={() => setMore(false)} />
          </div>
        </Dialog>
      )}
    </header>
  );
}

function DemoActions({ onDone }: { onDone?: () => void }) {
  const { t } = useI18n();
  const { id } = useLive();
  const store = useLiveStore();
  const [restarting, setRestarting] = useState(false);

  const startOver = async () => {
    setRestarting(true);
    await store.startOver();
    setRestarting(false);
    onDone?.();
  };

  return (
    <>
      {id && (
        <Link href={`/m/${id}`} prefetch={false} className={ITEM}>
          {t.app.ownerView}
        </Link>
      )}
      <button type="button" onClick={startOver} disabled={restarting || !id} className={ITEM}>
        {t.app.startOver}
      </button>
    </>
  );
}
