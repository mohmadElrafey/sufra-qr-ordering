"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { signIn } from "@/client/admin-api";
import { LanguageSwitch } from "@/components/ui/language-switch";
import { useI18n } from "@/i18n/provider";
import type { AdminError } from "@/shared/admin-protocol";
import { useAdminText } from "./admin-text";
import { ProblemText } from "./problem-text";

export function SignIn() {
  const t = useAdminText();
  const { t: site } = useI18n();
  const router = useRouter();
  const id = useId();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<AdminError | null>(null);
  const [sending, setSending] = useState(false);
  const [opening, startTransition] = useTransition();
  const busy = sending || opening;

  const submit = async () => {
    if (busy || password === "") return;
    setSending(true);
    setError(null);
    const reply = await signIn(password);
    setSending(false);
    if (reply.ok) startTransition(() => router.refresh());
    else setError(reply.error);
  };

  return (
    <main className="oilcloth grid min-h-dvh place-items-center p-5">
      <div className="w-full max-w-md bg-enamel p-3 shadow-card">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
          className="border-2 border-rim px-6 pb-5 pt-9"
        >
          <h1 className="text-center font-display text-4xl leading-tight text-tomato">
            {t.signIn.title}
          </h1>
          <label htmlFor={id} className="mt-6 block font-semibold">
            {t.signIn.password}
          </label>
          <input
            id={id}
            type="password"
            autoComplete="current-password"
            autoFocus
            dir="ltr"
            maxLength={500}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-invalid={error === "wrong_password"}
            aria-describedby={error ? `${id}-error` : undefined}
            className="mt-0.5 min-h-12 w-full rounded-lg border border-steel-500 bg-white px-3 text-lg"
          />
          {error && (
            <p id={`${id}-error`} role="alert" className="mt-1 font-semibold text-tomato">
              {error === "offline" || error === "storage_unavailable" ? (
                site.errors[error]
              ) : (
                <ProblemText problem={error} />
              )}
            </p>
          )}
          <button
            type="submit"
            aria-disabled={busy}
            className="on-dark mt-4 min-h-12 w-full rounded-lg bg-rim text-lg font-bold text-white hover:brightness-125"
          >
            {busy ? t.signIn.busy : t.signIn.action}
          </button>
          <div className="mt-3 text-center">
            <LanguageSwitch />
          </div>
        </form>
      </div>
    </main>
  );
}
