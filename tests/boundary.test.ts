import { describe, expect, it } from "vitest";
import { pickLocale } from "@/i18n/locale";
import { commandSchema, guestIdSchema } from "@/shared/protocol";
import { call, line, ME, place } from "./helpers";

describe("choosing the language", () => {
  it.each([
    ["ar", "en-US", "ar"],
    [undefined, "ar-EG,ar;q=0.9,en;q=0.8", "ar"],
    [undefined, "en-US,en;q=0.9,ar;q=0.8", "en"],
    [undefined, "fr-FR,ar;q=0.8,en;q=0.5", "ar"],
    [undefined, "en;q=0.3, ar;q=0.7", "ar"],
    [undefined, "ar;q=0", "en"],
    [undefined, "de", "en"],
    ["xx", null, "en"],
  ])("saved %s, browser %s: %s", (saved, header, expected) => {
    expect(pickLocale(saved, header)).toBe(expected);
  });
});

describe("commands from the network", () => {
  it("strips prices and unknown fields", () => {
    const body = { ...place("a"), total: 1, lines: [{ ...line("tea"), unitPrice: 1 }] };
    expect(commandSchema.parse(body)).toEqual(place("a", 7, [line("tea")]));
  });

  it.each([
    ["nothing", undefined],
    ["an unknown type", { type: "dropTables" }],
    ["a script in an id", { type: "undoMove", moveId: "<script>" }],
    ["a huge note", place("a", 7, [line("tea", { note: "x".repeat(10_000) })])],
    ["too many lines", place("a", 7, Array(500).fill(line("tea")))],
    ["a quantity as text", { ...place("a"), lines: [{ ...line("tea"), quantity: "1" }] }],
    ["an unknown status", { type: "moveOrder", moveId: "m", orderId: "a", to: "free" }],
    ["an order in nobody's name", { ...place("a"), guest: undefined }],
    ["a call in a made-up name", { ...call("c", "waiter"), guest: "table-7" }],
    ["joining a table, which no longer exists", { type: "joinTable", table: 7 }],
  ])("rejects %s", (_, body) => {
    expect(commandSchema.safeParse(body).success).toBe(false);
  });

  it("accepts a guest taking back their call", () => {
    const command = { type: "cancelCall", callId: "c", guest: ME };
    expect(commandSchema.parse(command)).toEqual(command);
  });

  it("accepts only well-formed guest ids", () => {
    expect(guestIdSchema.safeParse("../../etc/passwd").success).toBe(false);
    expect(guestIdSchema.safeParse("A".repeat(32)).success).toBe(false);
    expect(guestIdSchema.safeParse(ME).success).toBe(true);
  });
});
