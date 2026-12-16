import { memo, type ComponentType } from "react";
import type { Art } from "@/domain/art";
import * as Cold from "./grill-sweets-drinks";
import { Plate } from "./parts";
import * as Hot from "./starters-and-mains";

/** For a dish without a drawing of its own: the enamel plate, laid and waiting. */
function LaidPlate() {
  return (
    <Plate>
      <g stroke="#66747A" strokeWidth="3" strokeLinecap="round" fill="none">
        <path d="M40 28V38Q40 44 44 44Q48 44 48 38V28M44 28V72" />
        <path d="M58 72V28Q66 34 64 48Q63 52 58 52" />
      </g>
    </Plate>
  );
}

const DRAWINGS: Record<Art, ComponentType> = {
  plate: LaidPlate,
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

type Props = { art: Art; className?: string };

/**
 * Decorative: the dish name always stands next to it. The drawings are most of the page's elements,
 * and memo keeps them out of the render that follows every order.
 */
export const DishArt = memo(function DishArt({ art, className }: Props) {
  const Drawing = DRAWINGS[art];
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true" focusable="false">
      <Drawing />
    </svg>
  );
});
