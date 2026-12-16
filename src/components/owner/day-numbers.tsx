"use client";

import { DishArt } from "@/components/dishes";
import { getItem } from "@/domain/menu";
import type { Restaurant } from "@/domain/restaurant";
import { dayNumbers } from "@/domain/stats";
import { useI18n } from "@/i18n/provider";

/** Today's till roll: the figures an owner asks for at closing time. */
export function DayNumbers({ restaurant }: { restaurant: Restaurant }) {
  const { t, pick, format } = useI18n();
  const { orders, revenue, averagePrepMs, bestSellers } = dayNumbers(restaurant.orders);
  const rows = [
    [t.owner.orders, String(orders)],
    [t.owner.revenue, format.price(revenue)],
    [
      t.owner.prep,
      averagePrepMs === null ? t.owner.noData : t.minutes(Math.round(averagePrepMs / 60_000)),
    ],
  ] as const;

  return (
    <section aria-labelledby="today">
      <h2 id="today" className="text-2xl font-extrabold">
        {t.owner.today}
      </h2>
      <p className="text-ink-soft">{t.owner.since(format.time(restaurant.openedAt))}</p>
      <dl className="mt-3 border-t-2 border-ink">
        {rows.map(([name, value]) => (
          <div key={name} className="border-b border-line py-2">
            <dt className="text-ink-soft">{name}</dt>
            <dd className="tabular text-4xl font-extrabold leading-tight">{value}</dd>
          </div>
        ))}
      </dl>
      <h3 className="mt-6 text-lg font-bold">{t.owner.bestSellers}</h3>
      <ol className="mt-1">
        {bestSellers.map(({ itemId, quantity }) => (
          <li key={itemId} className="flex items-center gap-3 border-b border-line py-1.5">
            <DishArt itemId={itemId} className="size-10 shrink-0" />
            <span className="flex-1 font-semibold">{pick(getItem(itemId).name)}</span>
            <span className="tabular text-ink-soft">{t.owner.sold(quantity)}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
