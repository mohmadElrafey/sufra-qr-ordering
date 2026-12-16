/** The drawings a dish can have. The neutral plate comes first: it fits a dish without its own. */
export const ART = [
  "plate",
  "taameya",
  "lentil-soup",
  "baba-ghanoug",
  "salad",
  "koshari",
  "molokhia",
  "fattah",
  "bechamel",
  "mahshi",
  "kofta",
  "shish",
  "hawawshi",
  "om-ali",
  "rice-pudding",
  "lemon-mint",
  "karkadeh",
  "mango",
  "tea",
] as const;

export type Art = (typeof ART)[number];
