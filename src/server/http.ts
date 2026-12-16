import "server-only";
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { viewForTable } from "@/domain/restaurant";
import type { ApiError, ErrorBody, Snapshot } from "@/shared/protocol";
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

const NO_STORE = { "Cache-Control": "private, no-store" };

export function toSnapshot(demo: StoredDemo, now: number, table?: number): Snapshot {
  const state = table === undefined ? demo.state : viewForTable(demo.state, table);
  return { version: demo.version, now, state };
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
export function visitorKey(headers: Headers): string {
  const address = headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  return `create:${createHash("sha256").update(address).digest("base64url").slice(0, 24)}`;
}

const MAX_BODY_BYTES = 16 * 1024;

/** Returns undefined for anything that is not small, valid JSON. */
export async function readJson(request: Request): Promise<unknown> {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return undefined;
  if (!request.headers.get("content-type")?.startsWith("application/json")) return undefined;
  try {
    const body = await request.text();
    return body.length > MAX_BODY_BYTES ? undefined : JSON.parse(body);
  } catch {
    return undefined;
  }
}
