"use client";

import { useLive } from "@/client/live-context";
import { DishArt } from "@/components/dishes";
import { Dialog } from "@/components/ui/dialog";
import { useI18n } from "@/i18n/provider";
import type { Kitchen } from "./use-kitchen";

export function SoldOutDialog({ kitchen, onClose }: { kitchen: Kitchen; onClose: () => void }) {
  const { t, pick } = useI18n();
  const { soldOut, content } = useLive();
  return (
    <Dialog title={t.kitchen.soldOutTitle} onClose={onClose} className="max-w-4xl">
      <div className="px-5 pb-5 pt-3">
        <p className="text-ink-soft">{t.kitchen.soldOutBody}</p>
        {content.menu.map((category) => (
          <fieldset key={category.id} className="mt-4">
            <legend className="font-bold">{pick(category.name)}</legend>
            <div className="mt-1 grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
              {category.items.map((item) => {
                const out = soldOut.includes(item.id);
                return (
                  <label
                    key={item.id}
                    className="flex min-h-12 items-center gap-3 border-b border-line has-focus-visible:outline-2 has-focus-visible:outline-rim"
                  >
                    <DishArt
                      art={item.art}
                      className={`size-9 ${out ? "opacity-40 grayscale" : ""}`}
                    />
                    <span className={`flex-1 text-lg font-semibold ${out ? "line-through" : ""}`}>
                      {pick(item.name)}
                    </span>
                    {out && <span className="font-bold text-tomato">{t.kitchen.soldOut}</span>}
                    <input
                      type="checkbox"
                      role="switch"
                      checked={out}
                      aria-label={`${pick(item.name)}: ${t.kitchen.soldOut}`}
                      onChange={(event) => kitchen.setSoldOut(item.id, event.target.checked)}
                      className="peer sr-only"
                    />
                    <span className="flex h-6 w-11 items-center rounded-full bg-steel-300 p-0.5 transition-colors peer-checked:bg-tomato peer-checked:*:translate-x-5 rtl:peer-checked:*:-translate-x-5">
                      <span className="size-5 rounded-full bg-white transition-transform" />
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        ))}
      </div>
    </Dialog>
  );
}
