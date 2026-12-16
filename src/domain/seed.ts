import type { Cart } from "./cart";
import { STATUSES, type DraftLine, type Order, type Status } from "./orders";
import { priceLine, type Restaurant } from "./restaurant";
import type { Locale, Text } from "./text";

const MINUTE = 60_000;

/** [menu item, quantity, choices, note] */
type SeedLine = [string, number, string[]?, Text?];
type SeedOrder = {
  table: number;
  lines: SeedLine[];
  /** Minutes ago the order entered each status, in status order. */
  ago: [number, number?, number?, number?];
  ticked?: number[];
  paid?: boolean;
};

/** Lunch service so far. Order numbers follow the position in this list. */
const SERVICE: SeedOrder[] = [
  {
    table: 3,
    ago: [214, 212, 200, 198],
    paid: true,
    lines: [
      ["koshari", 2, ["large"]],
      ["karkadeh", 2, ["cold"]],
    ],
  },
  {
    table: 8,
    ago: [196, 195, 183, 181],
    paid: true,
    lines: [
      ["taameya", 2],
      ["tea", 3],
    ],
  },
  {
    table: 1,
    ago: [181, 179, 163, 161],
    paid: true,
    lines: [
      ["molokhia", 2, ["leg"]],
      ["salad", 1],
      ["lemon-mint", 2, ["normal"]],
    ],
  },
  {
    table: 5,
    ago: [170, 168, 156, 155],
    paid: true,
    lines: [
      ["koshari", 3, ["regular", "onions"]],
      ["mango", 1],
    ],
  },
  {
    table: 10,
    ago: [152, 150, 133, 131],
    paid: true,
    lines: [
      ["kofta", 1, ["half"]],
      ["baba-ghanoug", 1],
      ["tea", 2],
    ],
  },
  {
    table: 2,
    ago: [139, 138, 124, 122],
    paid: true,
    lines: [
      ["bechamel", 2],
      ["lemon-mint", 2, ["less"]],
    ],
  },
  {
    table: 11,
    ago: [121, 119, 107, 106],
    paid: true,
    lines: [
      ["hawawshi", 2, ["hot"]],
      ["karkadeh", 2, ["cold"]],
    ],
  },
  {
    table: 6,
    ago: [108, 106, 91, 89],
    paid: true,
    lines: [
      ["fattah", 1],
      ["lentil-soup", 2],
      ["tea", 2],
    ],
  },
  {
    table: 4,
    ago: [95, 94, 83, 82],
    paid: true,
    lines: [
      ["koshari", 2, ["large", "shatta"]],
      ["om-ali", 1],
    ],
  },
  {
    table: 8,
    ago: [84, 82, 68, 66],
    paid: true,
    lines: [
      ["shish", 2],
      ["lemon-mint", 3, ["normal"]],
    ],
  },
  {
    table: 1,
    ago: [71, 69, 56, 54],
    paid: true,
    lines: [
      ["mahshi", 1],
      ["molokhia", 1, ["breast"]],
      ["mango", 2],
    ],
  },
  {
    table: 3,
    ago: [52, 50, 38, 36],
    lines: [
      ["kofta", 1, ["half", "tahini"]],
      ["salad", 2],
      ["lemon-mint", 3, ["normal"]],
    ],
  },
  {
    table: 9,
    ago: [41, 40, 29, 28],
    lines: [
      ["lentil-soup", 2],
      ["koshari", 1, ["regular"]],
    ],
  },
  {
    table: 2,
    ago: [33, 32, 21, 20],
    lines: [
      ["taameya", 1, ["tahini"]],
      ["baba-ghanoug", 1, ["bread"]],
    ],
  },
  {
    table: 5,
    ago: [16.4, 14.8],
    ticked: [0],
    lines: [
      ["fattah", 2, [], { en: "Vinegar on the side", ar: "الخل لوحده" }],
      ["salad", 1],
    ],
  },
  {
    table: 12,
    ago: [13.5, 12.2, 1.3],
    lines: [
      ["hawawshi", 2, ["mild", "cheese"]],
      ["karkadeh", 2, ["cold"]],
    ],
  },
  {
    table: 2,
    ago: [11.9, 10.7, 0.4],
    lines: [
      ["kofta", 1, ["quarter"]],
      ["mango", 2],
    ],
  },
  {
    table: 9,
    ago: [8.2, 7.1],
    ticked: [1],
    lines: [
      ["shish", 2, ["toumeya"]],
      ["lemon-mint", 2, ["less"]],
    ],
  },
  {
    table: 6,
    ago: [3.3],
    lines: [
      ["bechamel", 1],
      ["lemon-mint", 1, ["none"]],
    ],
  },
  {
    table: 11,
    ago: [0.8],
    lines: [
      ["koshari", 2, ["large", "onions"]],
      ["tea", 2],
    ],
  },
];

const draft = ([itemId, quantity, choices = [], note]: SeedLine, locale: Locale): DraftLine => ({
  itemId,
  quantity,
  choices,
  note: note?.[locale] ?? "",
});

function buildOrder(seed: SeedOrder, index: number, now: number, locale: Locale): Order {
  const at = (minutes: number) => Math.round(now - minutes * MINUTE);
  const times: Order["times"] = { new: at(seed.ago[0]) };
  let status: Status = "new";
  STATUSES.forEach((s, i) => {
    const minutes = seed.ago[i];
    if (minutes === undefined) return;
    status = s;
    Object.assign(times, { [s]: at(minutes) });
  });

  const lines = seed.lines.map((line, i) => {
    const priced = priceLine(draft(line, locale));
    if (!priced) throw new Error(`Seed order ${index + 1} has an invalid line: ${line[0]}`);
    return { ...priced, done: seed.ticked?.includes(i) ?? false };
  });

  return {
    id: `seed-${index + 1}`,
    number: index + 1,
    table: seed.table,
    lines,
    status,
    times,
    settledAt: seed.paid ? at((seed.ago[3] ?? 0) - 10) : null,
  };
}

/**
 * A restaurant in the middle of lunch. It depends only on its arguments, so the server can
 * render it into the first response before any demo has been stored.
 */
export function seedRestaurant(now: number, locale: Locale): Restaurant {
  return {
    openedAt: now - 222 * MINUTE,
    nextNumber: SERVICE.length + 1,
    orders: SERVICE.map((seed, i) => buildOrder(seed, i, now, locale)),
    soldOut: ["rice-pudding"],
    calls: [{ id: "seed-call", table: 3, kind: "bill", at: now - 0.7 * MINUTE }],
    moves: [],
    phoneJoinedAt: null,
  };
}

/** The visitor's phone arrives with something chosen, so one tap is enough to see a ticket print. */
export const SAMPLE_CART: Cart = [
  { itemId: "koshari", quantity: 1, choices: ["large", "onions"], note: "" },
  { itemId: "lemon-mint", quantity: 2, choices: ["normal"], note: "" },
];
