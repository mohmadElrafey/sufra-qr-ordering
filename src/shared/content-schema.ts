import { z } from "zod";
import { ART } from "@/domain/art";
import type { ContentDocument, DocumentItem } from "@/domain/content";
import { LIMITS } from "@/domain/limits";
import { cleanText, type Text } from "@/domain/text";

export const CONTENT_LIMITS = {
  nameLength: 60,
  descriptionLength: 200,
  /** Piastres. */
  maxPrice: 10_000_00,
  tables: { min: 2, max: 60 },
  vatPercent: { min: 0, max: 30 },
  waitMinutes: { min: 1, max: 120 },
  categories: 15,
  items: 120,
  groupsPerItem: 4,
} as const;

/** What can be wrong with a field. The dashboard has a sentence for each, in both languages. */
export const ISSUES = [
  "required",
  "both_languages",
  "too_long",
  "price",
  "extra_price",
  "tables",
  "vat",
  "wait",
  "late_after_soon",
  "needs_choice",
  "too_many_choices",
  "too_many_items",
  "too_many_categories",
  "nothing_visible",
  "other",
] as const;
export type Issue = (typeof ISSUES)[number];

const issue = (code: Issue) => code;

const id = z.string().regex(/^[A-Za-z0-9-]{1,64}$/);
const plain = (max: number) =>
  z
    .string()
    .transform(cleanText)
    .pipe(z.string().max(max, issue("too_long")));
const filled = (max: number) => plain(max).pipe(z.string().min(1, issue("required")));
const name = z.object({
  en: filled(CONTENT_LIMITS.nameLength),
  ar: filled(CONTENT_LIMITS.nameLength),
});
const whole = (range: { min: number; max: number }, code: Issue) =>
  z.int(issue(code)).min(range.min, issue(code)).max(range.max, issue(code));
/** Whole pounds, because the menu shows no decimals. */
const price = (minPounds: number, code: Issue) =>
  whole({ min: minPounds * 100, max: CONTENT_LIMITS.maxPrice }, code).multipleOf(100, issue(code));

const unique = (ids: readonly string[]) => new Set(ids).size === ids.length;

const description = z
  .object({
    en: plain(CONTENT_LIMITS.descriptionLength),
    ar: plain(CONTENT_LIMITS.descriptionLength),
  })
  .superRefine((text: Text, context) => {
    for (const [language, other] of [
      ["en", "ar"],
      ["ar", "en"],
    ] as const) {
      if (text[language] || !text[other]) continue;
      context.addIssue({ code: "custom", path: [language], message: issue("both_languages") });
    }
  });

const optionGroup = z.object({
  id,
  kind: z.enum(["one", "many"]),
  name,
  choices: z
    .array(z.object({ id, name, price: price(0, "extra_price") }))
    .min(1, issue("needs_choice")),
});

export const itemSchema: z.ZodType<DocumentItem> = z
  .object({
    id,
    name,
    description,
    price: price(1, "price"),
    art: z.enum(ART),
    soldOut: z.boolean(),
    hidden: z.boolean(),
    options: z.array(optionGroup).max(CONTENT_LIMITS.groupsPerItem, issue("too_many_choices")),
  })
  .refine(({ options }) => unique(options.map((g) => g.id)), issue("other"))
  // Orders name a choice by its id alone, so it must be unique in the whole dish.
  .refine(({ options }) => unique(options.flatMap((g) => g.choices.map((c) => c.id))), {
    error: issue("other"),
  })
  .refine(({ options }) => options.flatMap((g) => g.choices).length <= LIMITS.choicesPerItem, {
    error: issue("too_many_choices"),
    path: ["options"],
  });

export const categorySchema = z.object({
  id,
  name,
  hidden: z.boolean(),
  items: z.array(itemSchema),
});

const wait = z
  .object({
    soon: whole(CONTENT_LIMITS.waitMinutes, "wait"),
    late: whole(CONTENT_LIMITS.waitMinutes, "wait"),
  })
  .refine(({ soon, late }) => late > soon, { error: issue("late_after_soon"), path: ["late"] });

export const factsSchema = z.object({
  name,
  tables: whole(CONTENT_LIMITS.tables, "tables"),
  vatPercent: whole(CONTENT_LIMITS.vatPercent, "vat"),
  waits: z.object({ new: wait, preparing: wait, ready: wait }),
});

/** The whole document, checked in the dashboard, on every write and on every read. */
export const documentSchema: z.ZodType<ContentDocument> = factsSchema
  .extend({
    menu: z.array(categorySchema).max(CONTENT_LIMITS.categories, issue("too_many_categories")),
  })
  .superRefine(({ menu }, context) => {
    const items = menu.flatMap((c) => c.items);
    const report = (code: Issue) =>
      context.addIssue({ code: "custom", path: ["menu"], message: issue(code) });
    if (!unique(menu.map((c) => c.id)) || !unique(items.map((i) => i.id))) report("other");
    if (items.length > CONTENT_LIMITS.items) report("too_many_items");
    if (!menu.some((c) => !c.hidden && c.items.some((i) => !i.hidden))) report("nothing_visible");
  });
