import type { Command } from "@/domain/restaurant";
import type { ApiError, CreatedBody, ErrorBody, Snapshot } from "@/shared/protocol";

export type Failure = { error: ApiError; snapshot?: Snapshot };
export type Reply<T> = { ok: true; value: T } | ({ ok: false } & Failure);

export interface DemoApi {
  create(startOver: boolean): Promise<Reply<CreatedBody>>;
  /** `null` means nothing changed since `version`. */
  poll(id: string, version: number): Promise<Reply<Snapshot | null>>;
  send(id: string, command: Command): Promise<Reply<Snapshot>>;
}

const OFFLINE: Reply<never> = { ok: false, error: { code: "offline" } };
const TIMEOUT_MS = 10_000;

async function request<T>(url: string, init: RequestInit): Promise<Reply<T | null>> {
  try {
    const response = await fetch(url, {
      ...init,
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.status === 304) return { ok: true, value: null };
    if (response.ok) return { ok: true, value: (await response.json()) as T };
    // A gateway error page is not our JSON; treat it like a lost connection.
    const body = (await response.json().catch(() => null)) as ErrorBody | null;
    return body?.error ? { ok: false, ...body } : OFFLINE;
  } catch {
    return OFFLINE;
  }
}

const post = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

const required = <T>(reply: Reply<T | null>): Reply<T> =>
  reply.ok ? (reply.value === null ? OFFLINE : { ok: true, value: reply.value }) : reply;

/** `table` limits every answer to what that table's guest may see. */
export function createDemoApi(table?: number): DemoApi {
  const suffix = table === undefined ? "" : `?table=${table}`;
  return {
    create: async (startOver) =>
      required(await request<CreatedBody>("/api/demo", post({ startOver }))),
    poll: (id, version) =>
      request<Snapshot>(`/api/demo/${id}${suffix}`, {
        headers: { "If-None-Match": `"${version}"` },
      }),
    send: async (id, command) =>
      required(await request<Snapshot>(`/api/demo/${id}/commands${suffix}`, post(command))),
  };
}
