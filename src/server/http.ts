import "server-only";
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import type { Published } from "@/domain/content";
import { viewForTable } from "@/domain/restaurant";
import type { ApiError, ErrorBody, FullSnapshot, Snapshot, View } from "@/shared/protocol";
import { StorageNotConfigured } from "./store";
import type { StoredDemo } from "./store/types";

const STATUS_CODES: Partial<Record<ApiError["code"], number>> = {
  bad_request: 400,
  demo_not_found: 404,
  too_many_demos: 429,
  storage_unavailable: 503,
  storage_missing: 503,
  busy: 503,
};

export const NO_STORE = { "Cache-Control": "private, no-store" };

/** Everything a screen needs to start. */
export function toFullSnapshot(
  demo: StoredDemo,
  published: Published,
  now: number,
  table?: number,
): FullSnapshot {
  const state = table === undefined ? demo.state : viewForTable(demo.state, table);
  return { version: demo.version, now, state, published };
}

/** An update for a screen that is already open: the menu only travels when it has changed. */
export function toSnapshot(
  demo: StoredDemo,
  published: Published,
  now: number,
  view: View,
): Snapshot {
  const full = toFullSnapshot(demo, published, now, view.table);
  return view.content === published.version ? { ...full, published: undefined } : full;
}

export function sendJson<T>(body: T, headers: Record<string, string> = {}): NextResponse<T> {
  return NextResponse.json(body, { headers: { ...NO_STORE, ...headers } });
}

/** Rule violations answer 409 and include the current state, so the client can correct itself at once. */
export function sendError(error: ApiError, snapshot?: Snapshot): NextResponse<ErrorBody> {
  return NextResponse.json(
    { error, snapshot },
    { status: STATUS_CODES[error.code] ?? 409, headers: NO_STORE },
  );
}

export function sendStorageError(error: unknown): NextResponse<ErrorBody> {
  console.error(error);
  const missing = error instanceof StorageNotConfigured;
  return sendError({ code: missing ? "storage_missing" : "storage_unavailable" });
}

/** The rate limiter needs to tell visitors apart, not to know who they are. */
export function visitorKey(purpose: "create" | "sign-in", headers: Headers): string {
  const address = headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  return `${purpose}:${createHash("sha256").update(address).digest("base64url").slice(0, 24)}`;
}

const COMMAND_BYTES = 16 * 1024;

/** Returns undefined for anything that is not small, valid JSON. */
export async function readJson(request: Request, maxBytes = COMMAND_BYTES): Promise<unknown> {
  if (Number(request.headers.get("content-length") ?? 0) > maxBytes) return undefined;
  if (!request.headers.get("content-type")?.startsWith("application/json")) return undefined;
  try {
    const body = await readText(request, maxBytes);
    return body === null ? undefined : JSON.parse(body);
  } catch {
    return undefined;
  }
}

/** Null as soon as the body passes the limit. The length a client announces may be missing. */
async function readText(request: Request, maxBytes: number): Promise<string | null> {
  const decoder = new TextDecoder();
  let text = "";
  let bytes = 0;
  for await (const part of request.body ?? []) {
    bytes += part.byteLength;
    if (bytes > maxBytes) return null;
    text += decoder.decode(part, { stream: true });
  }
  return text + decoder.decode();
}
