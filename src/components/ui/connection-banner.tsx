"use client";

import { useLive } from "@/client/live-context";
import { useI18n } from "@/i18n/provider";

/** Says what is wrong with the connection and what can be done. Shows nothing while all is well. */
export function ConnectionBanner() {
  const { t } = useI18n();
  const { connection } = useLive();
  if (connection === "live") return null;
  const signedOut = connection === "signed_out";

  return (
    <div
      role="alert"
      className={`on-dark flex flex-wrap items-center justify-center gap-x-4 gap-y-1 px-4 py-2 font-semibold ${signedOut ? "bg-ink text-white" : "bg-saffron text-ink"}`}
    >
      <p>{signedOut ? t.connection.signedOut : t.connection.offline}</p>
      {signedOut && (
        // A full reload: staff get the sign-in form, and a guest's browser gets its id again.
        <a
          href=""
          className="flex min-h-10 items-center rounded-md border-2 border-current px-3 font-bold hover:bg-white/15"
        >
          {t.connection.reload}
        </a>
      )}
    </div>
  );
}
