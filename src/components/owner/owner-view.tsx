"use client";

import Link from "next/link";
import { useLive } from "@/client/live-context";
import { useOrigin } from "@/client/use-browser";
import { SignOutButton } from "@/components/staff/sign-out-button";
import { ConnectionBanner } from "@/components/ui/connection-banner";
import { UndoIcon } from "@/components/ui/icons";
import { LanguageSwitch } from "@/components/ui/language-switch";
import { useI18n } from "@/i18n/provider";
import { DayNumbers } from "./day-numbers";
import { PrintCards } from "./print-cards";
import { TableList } from "./table-list";

export function OwnerView() {
  const { t, pick } = useI18n();
  const { restaurant, content } = useLive();
  const origin = useOrigin();
  const linkTo = (table: number) => `${origin ?? ""}/t/${table}`;

  return (
    <>
      <div className="min-h-dvh print:hidden">
        <ConnectionBanner />
        <header className="border-b-2 border-ink">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 px-4 py-2 rtl:pt-4 sm:px-6">
            <h1 className="flex flex-wrap items-baseline gap-x-3 leading-none">
              <span className="font-display text-3xl text-tomato">{pick(content.name)}</span>
              <span className="text-lg font-semibold">{t.owner.title}</span>
            </h1>
            <div className="ms-auto flex items-center">
              <Link
                href="/kitchen"
                prefetch={false}
                className="flex min-h-11 items-center gap-2 rounded-lg px-2 font-semibold hover:bg-enamel-shade"
              >
                <UndoIcon className="size-4" />
                {t.owner.back}
              </Link>
              <LanguageSwitch />
              <SignOutButton className="flex min-h-11 items-center rounded-lg px-2 font-semibold hover:bg-enamel-shade" />
            </div>
          </div>
        </header>
        <main className="mx-auto grid max-w-6xl gap-x-12 gap-y-10 px-4 py-8 sm:px-6 lg:grid-cols-[20rem_1fr]">
          <DayNumbers restaurant={restaurant} />
          <TableList restaurant={restaurant} content={content} linkTo={linkTo} />
        </main>
      </div>
      {origin && <PrintCards content={content} linkTo={linkTo} />}
    </>
  );
}
