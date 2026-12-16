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
        | "demo_not_found"
        | "too_many_demos"
        | "storage_unavailable"
        | "storage_missing"
        | "busy"
        | "offline";
    };

export type ErrorBody = { error: ApiError; snapshot?: Snapshot };
export type CreatedBody = { id: string; snapshot: FullSnapshot };

export const demoIdSchema = z.string().regex(/^[A-Za-z0-9_-]{22}$/);
const key = z.string().regex(/^[A-Za-z0-9-]{1,64}$/);
const table = z.int().min(1).max(99);

/** Checks shape and size only; whether a command makes sense is decided by the domain. */
export const commandSchema: z.ZodType<Command> = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("placeOrder"),
    orderId: key,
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
    table,
    kind: z.enum(["waiter", "bill"]),
  }),
  z.object({ type: z.literal("closeCall"), callId: key }),
  z.object({ type: z.literal("joinTable"), table }),
]);

export const tableParamSchema = z.coerce.number().int().min(1).max(99);

/** The query of every demo request: whose view it is, and which content the client already has. */
export const viewSchema = z.object({
  table: tableParamSchema.optional(),
  content: z.coerce.number().int().min(0).optional(),
});
export type View = z.infer<typeof viewSchema>;
