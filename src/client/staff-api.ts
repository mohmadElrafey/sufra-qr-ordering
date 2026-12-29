import type { AdminError } from "@/shared/admin-protocol";

type Reply = { ok: true } | { ok: false; error: AdminError };

async function request(method: string, body?: unknown): Promise<Reply> {
  try {
    const response = await fetch("/api/staff/session", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    if (response.ok) return { ok: true };
    const answer = (await response.json()) as { error?: AdminError };
    return { ok: false, error: answer.error ?? "offline" };
  } catch {
    return { ok: false, error: "offline" };
  }
}

export const staffSignIn = (password: string) => request("POST", { password });
export const staffSignOut = () => request("DELETE");
