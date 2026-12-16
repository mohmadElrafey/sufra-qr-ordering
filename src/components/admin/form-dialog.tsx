"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Dialog } from "@/components/ui/dialog";
import { useAdminText } from "./admin-text";
import { ProblemText } from "./problem-text";
import type { Problem } from "./use-content";
import type { FieldIssues } from "./use-form";

const BUTTON = "min-h-11 rounded-lg px-4 font-bold disabled:opacity-60";

/**
 * A dialog that ends in one action on the live site. It stays open with everything typed until the
 * server has accepted it, and asks before throwing changes away.
 */
export function FormDialog(props: {
  title: string;
  action: string;
  danger?: boolean;
  dirty?: boolean;
  issues?: FieldIssues;
  onSubmit: () => Promise<Problem | null>;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}) {
  const { dirty = false, danger = false, issues = {}, onClose } = props;
  const t = useAdminText();
  const form = useRef<HTMLFormElement>(null);
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [failure, setFailure] = useState<{ problem: Problem } | null>(null);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  useEffect(() => {
    if (failure) form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [failure]);

  const corrected = failure?.problem === "fix_fields" && Object.keys(issues).length === 0;

  const submit = async () => {
    if (busy) return;
    setLeaving(false);
    setBusy(true);
    const problem = await props.onSubmit();
    setBusy(false);
    if (problem) setFailure({ problem });
    else onClose();
  };

  const requestClose = () => {
    if (busy) return;
    if (dirty) setLeaving(true);
    else onClose();
  };

  return (
    <Dialog title={props.title} onClose={requestClose} className={props.className ?? "max-w-lg"}>
      <form
        ref={form}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <div className="px-5 py-4">{props.children}</div>
        <div className="sticky bottom-0 z-10 border-t-2 border-ink bg-white px-5 py-3">
          {leaving ? (
            <div role="alert" className="flex flex-wrap items-center gap-2">
              <p className="me-auto font-semibold">{t.unsaved}</p>
              <button
                type="button"
                onClick={onClose}
                className={`${BUTTON} border-2 border-tomato text-tomato hover:bg-tomato-tint`}
              >
                {t.discard}
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => setLeaving(false)}
                className={`on-dark ${BUTTON} bg-rim text-white hover:brightness-125`}
              >
                {t.keepEditing}
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-end gap-2">
              {failure && !busy && !corrected && (
                <p role="alert" className="me-auto basis-full font-semibold text-tomato">
                  <ProblemText problem={failure.problem} />
                </p>
              )}
              <button
                type="button"
                onClick={requestClose}
                className={`${BUTTON} hover:bg-enamel-shade`}
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                aria-disabled={busy}
                className={`on-dark ${BUTTON} text-white ${
                  danger ? "bg-tomato hover:bg-tomato-deep" : "bg-rim hover:brightness-125"
                }`}
              >
                {busy ? t.saving : props.action}
              </button>
            </div>
          )}
        </div>
      </form>
    </Dialog>
  );
}
