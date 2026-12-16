"use client";

import { Plaque } from "@/components/ui/plaque";
import { QrCode } from "@/components/ui/qr-code";
import { tableNumbers, type Content } from "@/domain/content";
import { useI18n } from "@/i18n/provider";

type Props = { content: Content; linkTo: (table: number) => string };

/** Only exists on paper: four table cards to an A4 page, in both languages, with cutting lines. */
export function PrintCards({ content, linkTo }: Props) {
  const { t } = useI18n();
  return (
    <div className="hidden grid-cols-2 print:grid" aria-hidden="true">
      {tableNumbers(content).map((table) => (
        <div
          key={table}
          className="flex h-[136mm] break-inside-avoid flex-col items-center justify-center border border-dashed border-steel-300 p-6 text-center [print-color-adjust:exact]"
        >
          <p className="font-display text-3xl text-tomato">{content.name.en}</p>
          <p lang="ar" className="font-display text-3xl leading-tight text-tomato">
            {content.name.ar}
          </p>
          <Plaque
            number={table}
            label={t.table(table)}
            className="mt-3 h-16 min-w-16 px-2 text-5xl"
          />
          <QrCode value={linkTo(table)} label={t.invite.qr(table)} className="mt-3 size-[52mm]" />
          <p className="mt-2 text-xl font-bold">Scan to order</p>
          <p lang="ar" dir="rtl" className="text-xl font-bold">
            امسح الرمز واطلب
          </p>
        </div>
      ))}
    </div>
  );
}
