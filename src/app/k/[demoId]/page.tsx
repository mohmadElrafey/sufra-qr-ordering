import type { Metadata } from "next";
import { LiveProvider } from "@/client/live-context";
import { ConnectionBanner } from "@/components/demo/connection-banner";
import { ExpiredPage } from "@/components/demo/expired";
import { KitchenBoard } from "@/components/kitchen/kitchen-board";
import { dictionaryFor } from "@/i18n";
import { loadDemo } from "@/server/pages";
import { requestLocale } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: dictionaryFor(await requestLocale()).kitchen.pageTitle,
    robots: { index: false },
  };
}

export default async function KitchenPage({ params }: PageProps<"/k/[demoId]">) {
  const demo = await loadDemo((await params).demoId);
  if (!demo) return <ExpiredPage locale={await requestLocale()} />;
  return (
    <LiveProvider id={demo.id} snapshot={demo.snapshot}>
      <div className="flex h-dvh flex-col">
        <ConnectionBanner />
        <main className="min-h-0 flex-1">
          <KitchenBoard standalone />
        </main>
      </div>
    </LiveProvider>
  );
}
