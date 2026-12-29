import type { Metadata } from "next";
import { OwnerView } from "@/components/owner/owner-view";
import { StaffGate } from "@/components/staff/staff-gate";
import { dictionaryFor } from "@/i18n";
import { publishedContent } from "@/server/pages";
import { requestLocale } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await requestLocale();
  const { name } = (await publishedContent()).content;
  return {
    title: dictionaryFor(locale).owner.pageTitle(name[locale]),
    robots: { index: false, follow: false },
  };
}

export default function OwnerPage() {
  return (
    <StaffGate>
      <OwnerView />
    </StaffGate>
  );
}
