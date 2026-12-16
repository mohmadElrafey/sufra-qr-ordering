import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LiveProvider } from "@/client/live-context";
import { ConnectionBanner } from "@/components/demo/connection-banner";
import { ExpiredPage } from "@/components/demo/expired";
import { GuestApp } from "@/components/guest/guest-app";
import { JoinTable } from "@/components/guest/join-table";
import { isTable } from "@/domain/restaurant";
import { dictionaryFor } from "@/i18n";
import { loadDemo, publishedContent } from "@/server/pages";
import { rememberedDemoId, requestLocale } from "@/server/session";
import { tableParamSchema } from "@/shared/protocol";

type Props = PageProps<"/t/[demoId]/[table]">;

function parseTable(raw: string): number {
  const table = tableParamSchema.safeParse(raw);
  if (!table.success) notFound();
  return table.data;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const table = parseTable((await params).table);
  const locale = await requestLocale();
  const { name } = (await publishedContent()).content;
  return {
    title: dictionaryFor(locale).guest.title(table, name[locale]),
    robots: { index: false },
  };
}

export default async function GuestPage({ params }: Props) {
  const { demoId, table: rawTable } = await params;
  const table = parseTable(rawTable);
  const demo = await loadDemo(demoId, table);
  if (!demo) return <ExpiredPage locale={await requestLocale()} />;
  const { state, published } = demo.snapshot;
  if (!isTable(state, published.content, table)) notFound();
  // The visitor's own browser opening the link is not a second device joining.
  const isOtherDevice = (await rememberedDemoId()) !== demo.id;

  return (
    <LiveProvider id={demo.id} snapshot={demo.snapshot} table={table}>
      {isOtherDevice && <JoinTable table={table} />}
      <div className="oilcloth flex h-dvh flex-col">
        <ConnectionBanner />
        <main className="mx-auto min-h-0 w-full max-w-[32rem] flex-1">
          <GuestApp table={table} standalone />
        </main>
      </div>
    </LiveProvider>
  );
}
