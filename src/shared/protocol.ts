import { z } from "zod";
import type { Published } from "@/domain/content";
import { LIMITS } from "@/domain/limits";
import { STATUSES } from "@/domain/orders";
import type { Command, DomainError, Restaurant } from "@/domain/restaurant";

/**
 * What the server sends: a restaurant, its version and the server's clock. The published content only
 * comes along when the client does not have it yet.
 */
export type Snapshot = { version: number; now: number; state: Restaurant; published?: Published };
export type FullSnapshot = Snapshot & { published: Published };

export type ApiError =
  | DomainError
  | {
      code:
        | "bad_request"
        | "signed_out"
        | "too_many_requests"
        | "storage_unavailable"
        | "storage_missing"
        | "busy"
        | "offline";
    };

export type ErrorBody = { error: ApiError; snapshot?: Snapshot };

/** 128 random bits in hex: whoever holds it is that guest, so it must not be guessable. */
export const guestIdSchema = z.string().regex(/^[0-9a-f]{32}$/);
const key = z.string().regex(/^[A-Za-z0-9-]{1,64}$/);
const table = z.int().min(1).max(99);

/** Checks shape and size only; whether a command makes sense is decided by the domain. */
export const commandSchema: z.ZodType<Command> = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("placeOrder"),
    orderId: key,
    guest: guestIdSchema,
    table,
    lines: z
      .array(
        z.object({
          itemId: key,
          quantity: z.int().min(1).max(LIMITS.quantityPerLine),
          choices: z.array(key).max(LIMITS.choicesPerItem),
          note: z.string().max(LIMITS.noteLength * 2),
        }),
      )
      .min(1)
      .max(LIMITS.linesPerOrder),
    expected: z.int().min(0).optional(),
  }),
  z.object({ type: z.literal("moveOrder"), moveId: key, orderId: key, to: z.enum(STATUSES) }),
  z.object({ type: z.literal("undoMove"), moveId: key }),
  z.object({
    type: z.literal("tickLine"),
    orderId: key,
    line: z.int().min(0).max(LIMITS.linesPerOrder),
    done: z.boolean(),
  }),
  z.object({ type: z.literal("setSoldOut"), itemId: key, soldOut: z.boolean() }),
  z.object({
    type: z.literal("callStaff"),
    callId: key,
    guest: guestIdSchema,
    table,
    kind: z.enum(["waiter", "bill"]),
  }),
  z.object({ type: z.literal("cancelCall"), callId: key, guest: guestIdSchema }),
  z.object({ type: z.literal("closeCall"), callId: key }),
]);

export const tableParamSchema = z.coerce.number().int().min(1).max(99);

/** A guest's screen gets that guest's orders; a staff screen gets the whole restaurant. */
export const SIDES = ["guest", "staff"] as const;
export type Side = (typeof SIDES)[number];

/** The query of every request: which side is asking, and which content it already has. */
export const viewSchema = z.object({
  side: z.enum(SIDES),
  content: z.coerce.number().int().min(0).optional(),
});
export type View = z.infer<typeof viewSchema>;
