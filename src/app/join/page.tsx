import type { Metadata } from "next";
import Link from "next/link";
import { MessagePage, messageAction } from "@/components/ui/message-page";
import { dictionaryFor } from "@/i18n";
import { requestLocale } from "@/server/session";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Shown for a visitor's code that is forged, a day old, or was followed from another site. */
export default async function CodeExpiredPage() {
  const { phone, notFound } = dictionaryFor(await requestLocale());
  return (
    <MessagePage title={phone.expiredTitle} body={phone.expiredBody}>
      <Link href="/" className={messageAction} prefetch={false}>
        {notFound.action}
      </Link>
    </MessagePage>
  );
}
