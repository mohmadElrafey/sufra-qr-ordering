import type { AdminError, AdminErrorBody, SaveBody, SavedContent } from "@/shared/admin-protocol";

export type AdminReply<T> =
  { ok: true; value: T } | { ok: false; error: AdminError; current?: SavedContent };

async function request<T>(method: string, url: string, body?: unknown): Promise<AdminReply<T>> {
  try {
    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    const answer = await response.json();
    if (response.ok) return { ok: true, value: answer as T };
    return { ok: false, ...(answer as AdminErrorBody) };
  } catch {
    return { ok: false, error: "offline" };
  }
}

export const signIn = (password: string) =>
  request<unknown>("POST", "/api/admin/session", { password });

export const signOut = () => request<unknown>("DELETE", "/api/admin/session");

export const putContent = (body: SaveBody) =>
  request<SavedContent>("PUT", "/api/admin/content", body);
