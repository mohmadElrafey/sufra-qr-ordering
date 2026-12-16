"use client";

import { useEffect } from "react";
import { MessagePage, messageAction } from "@/components/ui/message-page";
import { useI18n } from "@/i18n/provider";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const { t } = useI18n();
  useEffect(() => console.error(error), [error]);
  return (
    <MessagePage title={t.crash.title} body={t.crash.body}>
      <button type="button" onClick={retry} className={messageAction}>
        {t.tryAgain}
      </button>
    </MessagePage>
  );
}
