import Link from "next/link";
import { MessagePage, messageAction } from "@/components/ui/message-page";
import { dictionaryFor } from "@/i18n";
import { requestLocale } from "@/server/session";

export default async function NotFound() {
  const { notFound } = dictionaryFor(await requestLocale());
  return (
    <MessagePage title={notFound.title} body={notFound.body}>
      <Link href="/" className={messageAction} prefetch={false}>
        {notFound.action}
      </Link>
    </MessagePage>
  );
}
