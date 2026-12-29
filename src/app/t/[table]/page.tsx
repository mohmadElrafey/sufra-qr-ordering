import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GuestScreen } from "@/components/guest/guest-screen";
import { dictionaryFor } from "@/i18n";
import { publishedContent } from "@/server/pages";
import { requestLocale } from "@/server/session";
import { tableParamSchema } from "@/shared/protocol";

type Props = PageProps<"/t/[table]">;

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

/** Where a table's printed code leads. */
export default async function TablePage({ params }: Props) {
  return <GuestScreen table={parseTable((await params).table)} />;
}
