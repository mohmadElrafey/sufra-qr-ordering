"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { CloseIcon } from "@/components/ui/icons";
import { useI18n } from "@/i18n/provider";

/**
 * Covers the guest's screen only. On the home page that screen is one half of the window, so a real
 * modal dialog would wrongly block the kitchen next to it. The menu behind is made inert by the parent.
 */
export function Sheet(props: {
  label: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const opener = document.activeElement;
    ref.current?.focus({ preventScroll: true });
    return () => {
      // The opener is inert until this sheet is gone, so wait for the next frame.
      requestAnimationFrame(() => {
        if (opener instanceof HTMLElement && opener.isConnected)
          opener.focus({ preventScroll: true });
      });
    };
  }, []);

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label={props.label}
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.stopPropagation();
        props.onClose();
      }}
      className="sheet-in absolute inset-0 z-20 flex flex-col bg-enamel outline-none"
    >
      <button
        type="button"
        onClick={props.onClose}
        aria-label={t.close}
        className="absolute end-2 top-2 z-10 grid size-11 place-items-center rounded-full bg-enamel/90 hover:bg-enamel-shade"
      >
        <CloseIcon />
      </button>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6 pt-4">
        {props.children}
      </div>
      {props.footer && <div className="border-t-2 border-ink bg-white p-3">{props.footer}</div>}
    </div>
  );
}
