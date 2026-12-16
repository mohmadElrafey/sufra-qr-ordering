import type { Metadata } from "next";
import { LiveProvider } from "@/client/live-context";
import { ExpiredPage } from "@/components/demo/expired";
import { OwnerView } from "@/components/owner/owner-view";
import { dictionaryFor } from "@/i18n";
import { loadDemo, publishedContent } from "@/server/pages";
import { requestLocale } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await requestLocale();
  const { name } = (await publishedContent()).content;
  return {
    title: dictionaryFor(locale).owner.pageTitle(name[locale]),
    robots: { index: false },
  };
}

export default async function OwnerPage({ params }: PageProps<"/m/[demoId]">) {
  const demo = await loadDemo((await params).demoId);
  if (!demo) return <ExpiredPage locale={await requestLocale()} />;
  return (
    <LiveProvider id={demo.id} snapshot={demo.snapshot}>
      <OwnerView />
    </LiveProvider>
  );
}
