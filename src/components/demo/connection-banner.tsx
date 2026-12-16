"use client";

import Link from "next/link";
import { useState } from "react";
import { useLive, useLiveStore } from "@/client/live-context";
import { useErrorText } from "@/components/ui/error-text";
import { useI18n } from "@/i18n/provider";

/** Says what is wrong with the connection and what can be done. Shows nothing while all is well. */
export function ConnectionBanner({ onHome = false }: { onHome?: boolean }) {
  const { t } = useI18n();
  const errorText = useErrorText();
  const { connection, problem } = useLive();
  const store = useLiveStore();
  const [busy, setBusy] = useState(false);
  if (connection === "live") return null;

  const retry = async () => {
    setBusy(true);
    await (connection === "gone" ? store.startOver() : store.retry());
    setBusy(false);
  };

  const text = {
    offline: t.connection.offline,
    gone: `${t.gone.title}. ${t.gone.body}`,
    failed: `${t.connection.failed} ${problem ? errorText(problem) : ""}`,
  }[connection];
  const action =
    "rounded-md border-2 border-current px-3 min-h-10 font-bold hover:bg-white/15 disabled:opacity-60";

  return (
    <div
      role="alert"
      className={`on-dark flex flex-wrap items-center justify-center gap-x-4 gap-y-1 px-4 py-2 font-semibold ${connection === "offline" ? "bg-saffron text-ink" : "bg-ink text-white"}`}
    >
      <p>{text}</p>
      {connection !== "offline" &&
        (onHome ? (
          <button type="button" onClick={retry} disabled={busy} className={action}>
            {connection === "gone" ? t.gone.action : t.tryAgain}
          </button>
        ) : (
          <Link href="/" className={`flex items-center ${action}`} prefetch={false}>
            {t.gone.action}
          </Link>
        ))}
    </div>
  );
}
