import { useLive } from "@/client/live-context";
import type { Totals } from "@/domain/pricing";
import { useI18n } from "@/i18n/provider";

export function TotalsTable({ totals }: { totals: Totals }) {
  const { t, format } = useI18n();
  const { vatPercent } = useLive().content;
  return (
    <dl className="tabular space-y-1 border-t-2 border-ink pt-3">
      <div className="flex justify-between">
        <dt>{t.guest.subtotal}</dt>
        <dd>{format.amount(totals.subtotal)}</dd>
      </div>
      <div className="flex justify-between">
        <dt>{t.guest.vat(vatPercent)}</dt>
        <dd>{format.amount(totals.vat)}</dd>
      </div>
      <div className="flex justify-between text-xl font-bold">
        <dt>{t.guest.total}</dt>
        <dd>{format.amount(totals.total)}</dd>
      </div>
    </dl>
  );
}
