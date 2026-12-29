import type { Command } from "@/domain/restaurant";
import type { ApiError, ErrorBody, Side, Snapshot } from "@/shared/protocol";

export type Failure = { error: ApiError; snapshot?: Snapshot };
export type Reply<T> = { ok: true; value: T } | ({ ok: false } & Failure);

/** The versions a screen has now. */
export type Known = { restaurant: number; content: number };

export interface RestaurantApi {
  /** `null` means nothing changed since what the screen already has. */
  poll(known: Known): Promise<Reply<Snapshot | null>>;
  send(command: Command, known: Known): Promise<Reply<Snapshot>>;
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

/** `side` says whose screen this is. The server answers a guest with that guest's orders only. */
export function createRestaurantApi(side: Side): RestaurantApi {
  const view = ({ content }: Known) => `?side=${side}&content=${content}`;
  return {
    poll: (known) =>
      request<Snapshot>(`/api/restaurant${view(known)}`, {
        headers: { "If-None-Match": `"${known.restaurant}-${known.content}"` },
      }),
    send: async (command, known) =>
      required(await request<Snapshot>(`/api/restaurant/commands${view(known)}`, post(command))),
  };
}
