"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { useI18n } from "@/i18n/provider";
import { CloseIcon } from "./icons";

/** A native modal dialog: the browser handles the focus trap, Escape and the inert background. */
export function Dialog(props: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}) {
  const { t } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        props.onClose();
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        // Browsers let a page stop only the first Escape; handled here, the parent always decides.
        event.preventDefault();
        props.onClose();
      }}
      onClose={() => {
        // Closed by the browser itself, such as a repeated back gesture. Closing is up to the parent.
        if (ref.current && !ref.current.open) ref.current.showModal();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) props.onClose();
      }}
      className={`max-h-[88dvh] w-[calc(100%-2rem)] overflow-hidden rounded-xl bg-enamel p-0 shadow-card ${props.className ?? "max-w-md"}`}
    >
      <div className="flex max-h-[88dvh] flex-col">
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-2.5">
          <h2 id={titleId} className="text-xl font-bold">
            {props.title}
          </h2>
          <button
            type="button"
            onClick={props.onClose}
            aria-label={t.close}
            className="-me-2 grid size-11 place-items-center rounded-lg hover:bg-enamel-shade"
          >
            <CloseIcon />
          </button>
        </div>
        <div className="min-h-0 overflow-y-auto">{props.children}</div>
      </div>
    </dialog>
  );
}
