import type { Metadata } from "next";
import { KitchenBoard } from "@/components/kitchen/kitchen-board";
import { StaffGate } from "@/components/staff/staff-gate";
import { ConnectionBanner } from "@/components/ui/connection-banner";
import { dictionaryFor } from "@/i18n";
import { publishedContent } from "@/server/pages";
import { requestLocale } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await requestLocale();
  const { name } = (await publishedContent()).content;
  return {
    title: dictionaryFor(locale).kitchen.pageTitle(name[locale]),
    robots: { index: false, follow: false },
  };
}

export default function KitchenPage() {
  return (
    <StaffGate>
      <div className="flex h-dvh flex-col">
        <ConnectionBanner />
        <main className="min-h-0 flex-1">
          <KitchenBoard />
        </main>
      </div>
    </StaffGate>
  );
}
