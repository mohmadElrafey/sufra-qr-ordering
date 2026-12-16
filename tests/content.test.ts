import { describe, expect, it, vi } from "vitest";
import { keepOrderable } from "@/domain/cart";
import { toContent, type Content, type ContentDocument } from "@/domain/content";
import { DEFAULT_DOCUMENT } from "@/domain/default-content";
import {
  moveCategory,
  moveItem,
  putCategory,
  putItem,
  removeCategory,
  removeItem,
} from "@/domain/edit-document";
import { allItems, findItem, fitChoices } from "@/domain/menu";
import { soldOutItems } from "@/domain/restaurant";
import { sampleCart, seedRestaurant } from "@/domain/seed";
import { dayNumbers } from "@/domain/stats";
import { parseWhole } from "@/client/whole-number";
import { ORIGINAL, readPublished, saveContent } from "@/server/content";
import { createMemoryStore } from "@/server/store/memory";
import { CONTENT_LIMITS, documentSchema } from "@/shared/content-schema";
import { CONTENT, emptyRestaurant, errorOf, line, NOW, place, run } from "./helpers";

const item = (id: string) => {
  const found = DEFAULT_DOCUMENT.menu.flatMap((c) => c.items).find((i) => i.id === id);
  if (!found) throw new Error(`no ${id}`);
  return found;
};
const edited = (...edits: ((d: ContentDocument) => ContentDocument)[]) =>
  toContent(edits.reduce((document, edit) => edit(document), DEFAULT_DOCUMENT));
const issuesOf = (document: unknown) => {
  const parsed = documentSchema.safeParse(document);
  return parsed.success ? [] : parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
};
const withItem = (change: object) => ({
  ...DEFAULT_DOCUMENT,
  menu: [
    {
      id: "only",
      name: { en: "a", ar: "ا" },
      hidden: false,
      items: [{ ...item("tea"), ...change }],
    },
  ],
});

describe("what the owner may save", () => {
  it("accepts the original content as it is", () => {
    expect(documentSchema.parse(DEFAULT_DOCUMENT)).toEqual(DEFAULT_DOCUMENT);
  });

  it.each([
    ["a name in one language", { name: { en: "Tea", ar: " " } }, "name.ar: required"],
    [
      "half a description",
      { description: { en: "", ar: "شاي" } },
      "description.en: both_languages",
    ],
    ["a price of zero", { price: 0 }, "price: price"],
    ["half a pound", { price: 150 }, "price: price"],
    ["no number", { price: NaN }, "price: price"],
    ["a huge price", { price: CONTENT_LIMITS.maxPrice + 100 }, "price: price"],
    ["a long name", { name: { en: "x".repeat(61), ar: "ا" } }, "name.en: too_long"],
    [
      "a group without choices",
      { options: [{ id: "g", kind: "one", name: { en: "a", ar: "ا" }, choices: [] }] },
      "options.0.choices: needs_choice",
    ],
  ])("refuses %s", (_, change, issue) => {
    expect(issuesOf(withItem(change))).toEqual([`menu.0.items.0.${issue}`]);
  });

  it("refuses choices that share an id, and more than an order can carry", () => {
    const choices = (count: number, id = (i: number) => `c${i}`) =>
      Array.from({ length: count }, (_, i) => ({
        id: id(i),
        name: { en: "a", ar: "ا" },
        price: 0,
      }));
    const group = (over: object) => ({
      id: "g",
      kind: "many",
      name: { en: "a", ar: "ا" },
      ...over,
    });
    expect(issuesOf(withItem({ options: [group({ choices: choices(12) })] }))).toEqual([]);
    expect(issuesOf(withItem({ options: [group({ choices: choices(13) })] }))).toEqual([
      "menu.0.items.0.options: too_many_choices",
    ]);
    expect(issuesOf(withItem({ options: [group({ choices: choices(2, () => "c") })] }))).toEqual([
      "menu.0.items.0: other",
    ]);
  });

  it("refuses repeated dish ids, unknown drawings and a menu nobody can see", () => {
    const [first] = DEFAULT_DOCUMENT.menu;
    expect(issuesOf({ ...DEFAULT_DOCUMENT, menu: [first, { ...first, id: "copy" }] })).toEqual([
      "menu: other",
    ]);
    expect(issuesOf(withItem({ art: "pizza" }))).toHaveLength(1);
    expect(issuesOf(withItem({ hidden: true }))).toEqual(["menu: nothing_visible"]);
    expect(issuesOf({ ...DEFAULT_DOCUMENT, menu: [] })).toEqual(["menu: nothing_visible"]);
  });

  it("checks the restaurant's own facts", () => {
    const waits = { ...DEFAULT_DOCUMENT.waits, new: { soon: 5, late: 5 } };
    expect(issuesOf({ ...DEFAULT_DOCUMENT, tables: 1, vatPercent: 31, waits })).toEqual([
      "tables: tables",
      "vatPercent: vat",
      "waits.new.late: late_after_soon",
    ]);
  });

  it("stores plain text only: no control or direction characters", () => {
    const parsed = documentSchema.parse(withItem({ name: { en: " Mint‮\n tea ", ar: "شاي" } }));
    expect(parsed.menu[0]?.items[0]?.name.en).toBe("Mint tea");
  });

  it("reads prices typed with Arabic digits", () => {
    expect(["٧٥", " 75 ", "7.5", "-1", "", "1e3"].map(parseWhole)).toEqual([
      75,
      75,
      NaN,
      NaN,
      NaN,
      NaN,
    ]);
  });
});

describe("edits", () => {
  const ids = (content: Content, category: string) =>
    content.menu.find((c) => c.id === category)?.items.map((i) => i.id);

  it("reorder, move between sections, and leave the rest alone", () => {
    expect(ids(edited(moveItem("tea", -1)), "drinks")).toEqual([
      "lemon-mint",
      "karkadeh",
      "tea",
      "mango",
    ]);
    expect(edited(moveItem("tea", 1), moveCategory("starters", -1))).toEqual(CONTENT);
    const moved = edited(putItem(item("tea"), "sweets"));
    expect(ids(moved, "sweets")).toEqual(["om-ali", "rice-pudding", "tea"]);
    expect(ids(moved, "drinks")).not.toContain("tea");
  });

  it("change a dish in its place and keep hidden ones off the site", () => {
    const content = edited(
      putItem({ ...item("karkadeh"), price: 50_00 }, "drinks"),
      putItem({ ...item("mango"), hidden: true }, "drinks"),
      removeItem("tea"),
      removeCategory("grill"),
      putCategory({ id: "sweets", name: { en: "Dessert", ar: "حلويات" }, hidden: true }),
      putCategory({ id: "new", name: { en: "New", ar: "جديد" }, hidden: false }),
    );
    expect(content.menu.map((c) => c.id)).toEqual(["starters", "mains", "drinks"]);
    expect(ids(content, "drinks")).toEqual(["lemon-mint", "karkadeh"]);
    expect(findItem(content.menu, "karkadeh")?.price).toBe(50_00);
    expect(JSON.stringify(content)).not.toContain("hidden");
  });
});

describe("a menu that changes while the restaurant is open", () => {
  const open = run(emptyRestaurant(), place("a", 7, [line("koshari", { choices: ["large"] })]));

  it("never touches an order that was already placed", () => {
    const content = edited(removeItem("koshari"));
    expect(errorOf(open, place("b", 7, [line("koshari", { choices: ["large"] })]), content)).toBe(
      "invalid_line",
    );
    expect(open.orders[0]?.lines[0]).toMatchObject({
      name: { en: "Koshari" },
      options: [{ en: "Large" }],
      unitPrice: 100_00,
    });
    expect(dayNumbers(open.orders)).toMatchObject({
      revenue: 100_00,
      bestSellers: [{ itemId: "koshari", name: { en: "Koshari" }, quantity: 1 }],
    });
  });

  it("refuses an order at prices the guest did not see", () => {
    const content = edited(putItem({ ...item("tea"), price: 30_00 }, "drinks"));
    const order = (expected: number) => place("b", 7, [line("tea", { quantity: 2 })], expected);
    expect(errorOf(open, order(50_00))).toBeNull();
    expect(errorOf(open, order(50_00), content)).toBe("prices_changed");
    expect(errorOf(open, order(60_00), content)).toBeNull();
  });

  it("starts a dish sold out until the kitchen switches it, and follows the owner otherwise", () => {
    const soldOutTea = edited(putItem({ ...item("tea"), soldOut: true }, "drinks"));
    expect(soldOutItems(open, CONTENT.menu)).toEqual(["rice-pudding"]);
    expect(soldOutItems(open, soldOutTea.menu)).toEqual(["rice-pudding", "tea"]);
    const back = run(open, { type: "setSoldOut", itemId: "rice-pudding", soldOut: false });
    expect(soldOutItems(back, soldOutTea.menu)).toEqual(["tea"]);
    const out = run(back, { type: "setSoldOut", itemId: "rice-pudding", soldOut: true });
    expect(out).toEqual(open);
  });

  it("lets guests finish at a table that was removed, but seats nobody new there", () => {
    const small = { ...CONTENT, tables: 3 };
    const atNine = run(open, place("b", 9));
    const bill = { type: "callStaff", callId: "c", table: 9, kind: "bill" } as const;
    expect(errorOf(atNine, bill, small)).toBeNull();
    expect(errorOf(atNine, place("c", 10), small)).toBe("unknown_table");
  });

  it("fits choices to a dish that changed", () => {
    const koshari = item("koshari");
    expect(fitChoices(koshari, ["gone", "onions"])).toEqual(["regular", "onions"]);
    expect(fitChoices(koshari, ["large", "regular"])).toEqual(["regular"]);
  });
});

describe("a new demo on any valid menu", () => {
  const onlyTea = toContent(withItem({}) as ContentDocument);
  const changedKoshari = edited(
    putItem({ ...item("koshari"), options: [] }, "mains"),
    removeItem("shish"),
  );
  const cases: [string, Content][] = [
    ["one dish and two tables", { ...onlyTea, tables: 2 }],
    ["only sold-out dishes", toContent(withItem({ soldOut: true }) as ContentDocument)],
    ["changed options and a missing dish", changedKoshari],
    ["few tables", { ...CONTENT, tables: 5 }],
    ["many tables", { ...CONTENT, tables: 60 }],
  ];

  it.each(cases)("is a working lunch service with %s", (_, content) => {
    const state = seedRestaurant(NOW, "ar", content);
    expect(state.orders).toHaveLength(20);
    for (const order of state.orders) {
      expect(order.lines.length).toBeGreaterThan(0);
      expect(order.table).toBeLessThanOrEqual(content.tables);
      expect(order.table).not.toBe(state.visitorTable);
      expect(new Set(order.lines.map((l) => l.itemId)).size).toBe(order.lines.length);
    }
    const cart = sampleCart(state, content.menu);
    expect(keepOrderable(cart, content.menu)).toEqual(cart);
    expect(cart.length > 0).toBe(
      allItems(content.menu).length > soldOutItems(state, content.menu).length,
    );
  });
});

describe("content in the store", () => {
  const open = () => createMemoryStore({ liveDemos: 3, demoLifetimeMs: 1000 });

  it("is the original until something is saved, and again after a restore", async () => {
    const store = open();
    expect(await readPublished(store)).toEqual(ORIGINAL);
    const document = { ...DEFAULT_DOCUMENT, vatPercent: 10 };
    expect(await saveContent(store, { version: 0, document }, NOW)).toMatchObject({
      saved: true,
      current: { version: 1, savedAt: NOW, document: { vatPercent: 10 } },
    });
    expect((await readPublished(store)).content.vatPercent).toBe(10);
    await saveContent(store, { version: 1, document: null }, NOW);
    expect(await readPublished(store)).toEqual({ ...ORIGINAL, version: 2 });
  });

  it("refuses to overwrite a newer version and hands it out instead", async () => {
    const store = open();
    const save = (tables: number) =>
      saveContent(store, { version: 0, document: { ...DEFAULT_DOCUMENT, tables } }, NOW);
    await save(20);
    expect(await save(30)).toMatchObject({
      saved: false,
      current: { version: 1, document: { tables: 20 } },
    });
  });

  it("falls back to the original and logs it when the stored document no longer fits", async () => {
    const store = open();
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await store.replaceContent(0, { menu: "broken" } as unknown as ContentDocument, NOW);
    expect(await readPublished(store)).toEqual({ ...ORIGINAL, version: 1 });
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
  });
});
