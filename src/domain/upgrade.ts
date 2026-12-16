import { DEFAULT_DOCUMENT } from "./default-content";
import { toContent } from "./content";
import { DEMO_TABLE } from "./limits";
import { allItems, chosenOptions, findItem } from "./menu";
import type { DraftLine, Order, OrderLine } from "./orders";
import type { Restaurant } from "./restaurant";

/** How a demo was stored before the menu could be edited. */
export type OldLine = DraftLine & Pick<OrderLine, "unitPrice" | "done">;
export type OldRestaurant = Omit<Restaurant, "orders" | "restocked" | "visitorTable"> & {
  orders: readonly (Omit<Order, "lines"> & { lines: readonly (OldLine | OrderLine)[] })[];
};

/**
 * Brings a stored demo to the current shape. Old demos were all made with the original menu, so that
 * is where the missing names come from. Demos live for a day; this can go once none are left.
 */
export function upgradeRestaurant(stored: Restaurant | OldRestaurant): Restaurant {
  const orders = stored.orders.map((order) => ({ ...order, lines: order.lines.map(describe) }));
  if ("visitorTable" in stored) return { ...stored, orders };

  // The list used to hold everything that was sold out, including what the menu started without.
  const original = allItems(toContent(DEFAULT_DOCUMENT).menu).filter((i) => i.soldOut);
  const byDefault = original.map((i) => i.id);
  return {
    ...stored,
    orders,
    soldOut: stored.soldOut.filter((id) => !byDefault.includes(id)),
    restocked: byDefault.filter((id) => !stored.soldOut.includes(id)),
    visitorTable: DEMO_TABLE,
  };
}

function describe(line: OldLine | OrderLine): OrderLine {
  if ("name" in line) return line;
  const item = findItem(DEFAULT_DOCUMENT.menu, line.itemId);
  return {
    ...line,
    name: item?.name ?? { en: line.itemId, ar: line.itemId },
    options: item ? chosenOptions(item, line.choices).map((c) => c.name) : [],
    art: item?.art ?? "plate",
  };
}
