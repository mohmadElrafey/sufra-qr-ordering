import type { Metadata } from "next";
import { LiveProvider } from "@/client/live-context";
import { ExpiredPage } from "@/components/demo/expired";
import { OwnerView } from "@/components/owner/owner-view";
import { dictionaryFor } from "@/i18n";
import { loadDemo } from "@/server/pages";
import { requestLocale } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: dictionaryFor(await requestLocale()).owner.pageTitle,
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
