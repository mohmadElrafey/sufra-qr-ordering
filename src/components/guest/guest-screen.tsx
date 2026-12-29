import Link from "next/link";
import { notFound } from "next/navigation";
import { LiveProvider } from "@/client/live-context";
import { ConnectionBanner } from "@/components/ui/connection-banner";
import { LanguageSwitch } from "@/components/ui/language-switch";
import { isTable } from "@/domain/restaurant";
import { dictionaryFor } from "@/i18n";
import { createGuestToken } from "@/server/guest-link";
import { loadRestaurant } from "@/server/pages";
import { pageGuest, requestLocale } from "@/server/session";
import { GuestApp } from "./guest-app";
import { PhoneCode } from "./phone-code";

/** A table for a visitor who did not scan one: always the same for the same guest. */
export function tableFor(guest: string, tables: number): number {
  return (Number.parseInt(guest.slice(0, 8), 16) % Math.max(1, tables)) + 1;
}

/**
 * The guest's page, for a scanned table or for a visitor of the site. It holds this guest's orders
 * and nobody else's; the kitchen is a different page behind the staff's sign-in.
 */
export async function GuestScreen({ table: scanned }: { table?: number }) {
  const guest = await pageGuest();
  // Every page request passes the proxy, which gives the browser its guest id.
  if (!guest) notFound();
  const snapshot = await loadRestaurant({ guest });
  const { content } = snapshot.published;
  const table = scanned ?? tableFor(guest, content.tables);
  if (!isTable(snapshot.state, content, table)) notFound();
  const { app } = dictionaryFor(await requestLocale());
  const scannedOnPhone = scanned !== undefined;
  const ownCode = scannedOnPhone ? null : createGuestToken(guest, snapshot.now);

  return (
    <LiveProvider side="guest" snapshot={snapshot}>
      <div className="oilcloth flex h-dvh min-h-[34rem] flex-col">
        {!scannedOnPhone && (
          <header className="flex flex-wrap items-center gap-x-4 border-b-2 border-ink bg-enamel px-4 py-1 sm:px-6">
            <p className="font-display text-[1.75rem] leading-none text-tomato rtl:pt-1.5 rtl:text-2xl">
              {app.name}
            </p>
            <h1 className="order-last w-full pb-1.5 text-sm font-semibold leading-tight text-ink-soft lg:order-none lg:w-auto lg:flex-1 lg:pb-0 lg:text-lg lg:text-ink">
              {app.line}
            </h1>
            <div className="ms-auto flex items-center">
              <Link
                href="/kitchen"
                prefetch={false}
                className="flex min-h-11 items-center rounded-lg px-2 font-semibold hover:bg-enamel-shade"
              >
                {app.staff}
              </Link>
              <LanguageSwitch />
            </div>
          </header>
        )}
        <ConnectionBanner />
        <main
          className={
            scannedOnPhone
              ? "mx-auto min-h-0 w-full max-w-[32rem] flex-1"
              : "flex min-h-0 flex-1 items-center justify-center gap-10 sm:p-5"
          }
        >
          {scannedOnPhone ? (
            <GuestApp guestId={guest} table={table} standalone />
          ) : (
            <>
              <div className="h-full w-full sm:max-h-[54rem] sm:w-[25rem] sm:rounded-[2.75rem] sm:bg-ink sm:p-2.5 sm:shadow-phone">
                <div className="h-full overflow-hidden sm:rounded-[2.2rem]">
                  <GuestApp guestId={guest} table={table} />
                </div>
              </div>
              {ownCode && <PhoneCode token={ownCode} />}
            </>
          )}
        </main>
      </div>
    </LiveProvider>
  );
}
