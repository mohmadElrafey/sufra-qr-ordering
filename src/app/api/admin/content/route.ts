import { refusalFor, refuse } from "@/server/admin";
import { saveContent } from "@/server/content";
import { readJson, sendJson } from "@/server/http";
import { getStore } from "@/server/store";
import { saveSchema, type SavedContent } from "@/shared/admin-protocol";

/** Far above the largest document the schema allows. */
const MAX_BYTES = 1024 * 1024;

/** Replaces the whole content, or restores the original. Live on the site at once. */
export async function PUT(request: Request) {
  const refusal = await refusalFor(request);
  if (refusal) return refusal;
  const body = saveSchema.safeParse(await readJson(request, MAX_BYTES));
  if (!body.success) return refuse("invalid");

  try {
    const { saved, current } = await saveContent(getStore(), body.data, Date.now());
    return saved ? sendJson<SavedContent>(current) : refuse("conflict", current);
  } catch (error) {
    console.error(error);
    return refuse("storage_unavailable");
  }
}
