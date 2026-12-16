"use client";

import { useRef, useState } from "react";
import { useOrigin } from "@/client/use-browser";
import { useLive } from "@/client/live-context";
import { Dialog } from "@/components/ui/dialog";
import { CheckIcon, OpenIcon, QrIcon } from "@/components/ui/icons";
import { Plaque } from "@/components/ui/plaque";
import { QrCode } from "@/components/ui/qr-code";
import { useI18n } from "@/i18n/provider";

function useGuestLink(): string | null {
  const origin = useOrigin();
  const { id, restaurant } = useLive();
  return origin && id ? `${origin}/t/${id}/${restaurant.visitorTable}` : null;
}

function Code({ link, className }: { link: string | null; className: string }) {
  const { t } = useI18n();
  const table = useLive().restaurant.visitorTable;
  if (!link) {
    return (
      <div
        role="status"
        aria-label={t.invite.preparing}
        className={`bg-enamel-shade ${className}`}
      />
    );
  }
  return <QrCode value={link} label={t.invite.qr(table)} className={className} />;
}

/** The folded card that stands on the table next to the phone. */
export function TentCard() {
  const { t } = useI18n();
  const link = useGuestLink();
  const { visitorTable, phoneJoinedAt } = useLive().restaurant;
  const joined = phoneJoinedAt !== null;
  return (
    <aside className="w-48 shrink-0 min-[75rem]:w-40 min-[85rem]:w-48">
      <div className="bg-enamel p-3 text-center shadow-card">
        <div className="border-2 border-rim px-2 pb-3 pt-3">
          <Plaque
            number={visitorTable}
            label={t.table(visitorTable)}
            className="size-14 text-4xl"
          />
          <Code link={link} className="mx-auto mt-2 aspect-square w-full" />
          <div role="status">
            {joined ? (
              <>
                <p className="flex items-center justify-center gap-1 text-lg font-bold leading-tight text-olive">
                  <CheckIcon /> {t.invite.joined}
                </p>
                <p className="mt-1 leading-tight text-ink-soft">{t.invite.joinedBody}</p>
              </>
            ) : (
              <>
                <p className="font-display text-2xl leading-tight text-tomato">{t.invite.title}</p>
                <p className="mt-1 text-balance text-[0.95rem] leading-snug text-ink-soft">
                  {t.invite.body}
                </p>
              </>
            )}
          </div>
        </div>
      </div>
      {/* The second half of the folded card, seen as a thin strip behind it. */}
      <div
        aria-hidden="true"
        className="mx-2 h-2 bg-steel-200 [clip-path:polygon(0_0,100%_0,96%_100%,4%_100%)]"
      />
      <p className="mt-4 text-balance text-center text-sm font-semibold leading-snug text-white">
        {t.app.demo}
      </p>
    </aside>
  );
}

/** The same invitation for screens without room for the card. */
export function InviteButton({ className = "" }: { className?: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`min-h-11 items-center gap-1.5 rounded-lg px-2 font-semibold hover:bg-enamel-shade ${className}`}
      >
        <QrIcon />
        {t.invite.button}
      </button>
      {open && <InviteDialog onClose={() => setOpen(false)} />}
    </>
  );
}

function InviteDialog({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const link = useGuestLink();
  const field = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      // Not allowed, or a plain http page: select the link so it can be copied by hand.
      field.current?.select();
    }
  };

  return (
    <Dialog title={t.invite.dialogTitle} onClose={onClose} className="max-w-sm">
      <div className="space-y-4 p-5">
        <p className="text-ink-soft">{t.invite.dialogBody}</p>
        <Code link={link} className="mx-auto aspect-square w-56" />
        <input
          ref={field}
          readOnly
          dir="ltr"
          value={link ?? ""}
          aria-label={t.invite.copy}
          onFocus={(event) => event.target.select()}
          className="min-h-11 w-full rounded-lg border border-steel-300 bg-white px-3 text-sm"
        />
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={copy}
            disabled={!link}
            className="on-dark min-h-11 rounded-lg bg-rim font-bold text-white hover:brightness-125"
          >
            <span aria-live="polite">{copied ? t.invite.copied : t.invite.copy}</span>
          </button>
          {link && (
            <a
              href={link}
              target="_blank"
              rel="noreferrer"
              className="flex min-h-11 items-center justify-center gap-2 rounded-lg border-2 border-rim font-bold text-rim hover:bg-enamel-shade"
            >
              {t.invite.open}
              <OpenIcon className="size-4" />
            </a>
          )}
        </div>
      </div>
    </Dialog>
  );
}
