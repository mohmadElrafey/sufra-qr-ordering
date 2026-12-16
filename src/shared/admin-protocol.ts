import { z } from "zod";
import type { ContentDocument } from "@/domain/content";
import { documentSchema } from "./content-schema";

/** The content as the dashboard edits it. `savedAt` is null while nothing was ever changed. */
export type SavedContent = {
  version: number;
  document: ContentDocument;
  savedAt: number | null;
  /** The stored document could not be read, so the site shows the original content. */
  unreadable: boolean;
};

export type AdminError =
  | "not_configured"
  | "signed_out"
  | "wrong_password"
  | "too_many_attempts"
  | "foreign_origin"
  | "invalid"
  | "conflict"
  | "storage_unavailable"
  | "offline";

/** After a conflict the answer carries the version that won. */
export type AdminErrorBody = { error: AdminError; current?: SavedContent };

export const signInSchema = z.object({ password: z.string().min(1).max(500) });

/** `document: null` brings the original content back. */
export const saveSchema = z.object({
  version: z.int().min(0),
  document: documentSchema.nullable(),
});
export type SaveBody = z.infer<typeof saveSchema>;
