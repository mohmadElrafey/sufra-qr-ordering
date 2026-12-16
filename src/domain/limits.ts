export const TABLES = Array.from({ length: 12 }, (_, i) => i + 1);

/** The table the visitor sits at on the home page. */
export const DEMO_TABLE = 7;

export const LIMITS = {
  ordersPerDemo: 80,
  linesPerOrder: 15,
  quantityPerLine: 10,
  itemsPerOrder: 30,
  noteLength: 120,
  undoDepth: 10,
  liveDemos: 400,
  demoLifetimeMs: 24 * 60 * 60 * 1000,
  creationsPerWindow: 20,
  creationWindowMs: 10 * 60 * 1000,
} as const;

export function isTable(value: number): boolean {
  return TABLES.includes(value);
}
