"use client";

import { useOrigin } from "@/client/use-browser";
import { QrCode } from "@/components/ui/qr-code";
import { useI18n } from "@/i18n/provider";

/**
 * The folded card that stands next to the phone on a large screen. Its code belongs to this
 * visitor alone: scanning it opens their own table and orders on their phone.
 */
export function PhoneCode({ token }: { token: string }) {
  const { t } = useI18n();
  const origin = useOrigin();
  const frame = "mx-auto aspect-square w-full";

  return (
    <aside className="hidden w-52 shrink-0 lg:block">
      <div className="bg-enamel p-3 text-center shadow-card">
        <div className="border-2 border-rim px-2 pb-3 pt-2">
          {origin ? (
            <QrCode value={`${origin}/join/${token}`} label={t.phone.qr} className={frame} />
          ) : (
            <div
              role="status"
              aria-label={t.phone.preparing}
              className={`bg-enamel-shade ${frame}`}
            />
          )}
          <p className="mt-1 font-display text-2xl leading-tight text-tomato">{t.phone.title}</p>
          <p className="mt-1 text-balance text-[0.95rem] leading-snug text-ink-soft">
            {t.phone.body}
          </p>
        </div>
      </div>
      {/* The second half of the folded card, seen as a thin strip behind it. */}
      <div
        aria-hidden="true"
        className="mx-2 h-2 bg-steel-200 [clip-path:polygon(0_0,100%_0,96%_100%,4%_100%)]"
      />
    </aside>
  );
}
