/** Where the visitor sits on the home page, if the restaurant has that many tables. */
export const DEMO_TABLE = 7;

export const LIMITS = {
  ordersPerDemo: 80,
  linesPerOrder: 15,
  quantityPerLine: 10,
  itemsPerOrder: 30,
  choicesPerItem: 12,
  noteLength: 120,
  undoDepth: 10,
  liveDemos: 400,
  demoLifetimeMs: 24 * 60 * 60 * 1000,
  creationsPerWindow: 20,
  creationWindowMs: 10 * 60 * 1000,
} as const;
