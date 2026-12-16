import Link from "next/link";
import { MessagePage, messageAction } from "@/components/ui/message-page";
import { dictionaryFor } from "@/i18n";
import type { Locale } from "@/domain/text";

export function ExpiredPage({ locale }: { locale: Locale }) {
  const { gone } = dictionaryFor(locale);
  return (
    <MessagePage title={gone.title} body={gone.body}>
      <Link href="/" className={messageAction} prefetch={false}>
        {gone.action}
      </Link>
    </MessagePage>
  );
}
