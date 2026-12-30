export const LIMITS = {
  /** Everything the restaurant takes in one service day. */
  ordersPerDay: 150,
  /** Unpaid orders one guest can have at a time. */
  openOrdersPerGuest: 6,
  /** Calls waiting for the staff at one time, across all guests. */
  openCalls: 40,
  linesPerOrder: 15,
  quantityPerLine: 10,
  itemsPerOrder: 30,
  choicesPerItem: 12,
  noteLength: 120,
  undoDepth: 10,
  /** A service day: after it the restaurant opens again with an empty board. */
  dayMs: 24 * 60 * 60 * 1000,
  /** Orders and calls one network address may send in a window. */
  guestActionsPerWindow: 30,
  guestWindowMs: 10 * 60 * 1000,
  /** Kitchen actions one network address may send in the same window. */
  staffActionsPerWindow: 240,
  /** New orders from one network address, so that one visitor cannot use up the day alone. */
  ordersPerAddress: 12,
  orderWindowMs: 60 * 60 * 1000,
} as const;
