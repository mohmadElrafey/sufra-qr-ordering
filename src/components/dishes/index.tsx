import type { ComponentType } from "react";
import * as Cold from "./grill-sweets-drinks";
import * as Hot from "./starters-and-mains";

const DRAWINGS: Record<string, ComponentType> = {
  taameya: Hot.Taameya,
  "lentil-soup": Hot.LentilSoup,
  "baba-ghanoug": Hot.BabaGhanoug,
  salad: Hot.Salad,
  koshari: Hot.Koshari,
  molokhia: Hot.Molokhia,
  fattah: Hot.Fattah,
  bechamel: Hot.Bechamel,
  mahshi: Hot.Mahshi,
  kofta: Cold.Kofta,
  shish: Cold.Shish,
  hawawshi: Cold.Hawawshi,
  "om-ali": Cold.OmAli,
  "rice-pudding": Cold.RicePudding,
  "lemon-mint": Cold.LemonMint,
  karkadeh: Cold.Karkadeh,
  mango: Cold.Mango,
  tea: Cold.Tea,
};

/** Decorative: the dish name always stands next to it. */
export function DishArt({ itemId, className }: { itemId: string; className?: string }) {
  const Drawing = DRAWINGS[itemId];
  if (!Drawing) return null;
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true" focusable="false">
      <Drawing />
    </svg>
  );
}
