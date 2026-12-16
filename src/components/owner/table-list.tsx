"use client";

import { PrintIcon } from "@/components/ui/icons";
import { Plaque } from "@/components/ui/plaque";
import { QrCode } from "@/components/ui/qr-code";
import { tableNumbers, type Content } from "@/domain/content";
import { totalsFor } from "@/domain/pricing";
import { openOrders, type Restaurant } from "@/domain/restaurant";
import { useI18n } from "@/i18n/provider";

type Props = { restaurant: Restaurant; content: Content; linkTo: (table: number) => string };

export function TableList({ restaurant, content, linkTo }: Props) {
  const { t } = useI18n();
  // A table that was removed while guests still sit there stays in the list until they have paid.
  const occupied = restaurant.orders.filter((o) => o.settledAt === null).map((o) => o.table);
  const tables = [...new Set([...tableNumbers(content), ...occupied])].sort((a, b) => a - b);
  return (
    <section aria-labelledby="tables">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="tables" className="text-2xl font-extrabold">
            {t.owner.tables}
          </h2>
          <p className="text-ink-soft">{t.owner.tablesBody}</p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="on-dark flex min-h-11 items-center gap-2 rounded-lg bg-rim px-4 font-bold text-white hover:brightness-125"
        >
          <PrintIcon />
          {t.owner.print}
        </button>
      </div>
      <ul className="mt-3 grid border-t-2 border-ink sm:grid-cols-2 sm:gap-x-8 xl:grid-cols-3">
        {tables.map((table) => (
          <TableRow
            key={table}
            table={table}
            restaurant={restaurant}
            vatPercent={content.vatPercent}
            link={linkTo(table)}
          />
        ))}
      </ul>
    </section>
  );
}

function TableRow(props: {
  table: number;
  restaurant: Restaurant;
  vatPercent: number;
  link: string;
}) {
  const { table, restaurant, vatPercent, link } = props;
  const { t, format } = useI18n();
  const orders = openOrders(restaurant, table);
  const call = restaurant.calls.find((c) => c.table === table);
  const total = totalsFor(
    orders.flatMap((o) => o.lines),
    vatPercent,
  ).total;

  return (
    <li className="flex items-center gap-3 border-b border-line py-3">
      <QrCode value={link} label={t.invite.qr(table)} className="size-20 shrink-0" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <Plaque number={table} label={t.table(table)} className="h-8 min-w-8 px-1 text-lg" />
          <span className={`tabular font-bold ${orders.length > 0 ? "" : "text-ink-soft"}`}>
            {orders.length > 0 ? format.amount(total) : t.owner.free}
          </span>
        </div>
        {call && (
          <p className="mt-0.5 text-sm font-bold text-tomato">
            {call.kind === "bill" ? t.owner.wantsBill : t.owner.callsWaiter}
          </p>
        )}
        <a
          href={link}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-8 items-center text-sm font-semibold text-rim underline underline-offset-4 pointer-coarse:min-h-11"
        >
          {t.owner.openTable}
          <span className="sr-only">: {t.table(table)}</span>
        </a>
      </div>
    </li>
  );
}
