"use client";

import { useRef, useState } from "react";
import { putContent } from "@/client/admin-api";
import type { ContentDocument } from "@/domain/content";
import type { Edit } from "@/domain/edit-document";
import type { AdminError, SavedContent } from "@/shared/admin-protocol";
import { documentSchema, ISSUES, type Issue } from "@/shared/content-schema";

export type Problem = AdminError | Issue | "fix_fields";
export type SaveStatus =
  { kind: "idle" | "saving" | "saved" } | { kind: "failed"; problem: Problem };

export type ContentEditor = ReturnType<typeof useContent>;

const asIssue = (message: string | undefined): Issue =>
  ISSUES.find((issue) => issue === message) ?? "other";

/**
 * The content on this screen and its way to the site. An edit shows at once and is sent at once;
 * edits made while another is on its way travel together in the next request. If the server refuses,
 * the screen goes back to what is really live.
 */
export function useContent(initial: SavedContent) {
  const [live, setLive] = useState(initial);
  const [document, setDocument] = useState(initial.document);
  const [status, setStatus] = useState<SaveStatus>({ kind: "idle" });
  // The same two values for code that runs between renders.
  const newest = useRef({ live: initial, document: initial.document });
  const sending = useRef<Promise<Problem | null> | null>(null);

  const show = (next: { live: SavedContent; document: ContentDocument }) => {
    newest.current = next;
    setLive(next.live);
    setDocument(next.document);
  };

  const fail = (problem: Problem): Problem => {
    setStatus({ kind: "failed", problem });
    return problem;
  };

  /** Sends one version. Returns what is wrong, or null. */
  async function send(document: ContentDocument | null): Promise<Problem | null> {
    setStatus({ kind: "saving" });
    const { live, document: shown } = newest.current;
    const reply = await putContent({ version: live.version, document });
    if (!reply.ok) {
      const current = reply.current ?? live;
      show({ live: current, document: current.document });
      return fail(reply.error);
    }
    const editedMeanwhile = newest.current.document !== shown;
    show({
      live: reply.value,
      document: editedMeanwhile ? newest.current.document : reply.value.document,
    });
    setStatus({ kind: "saved" });
    return editedMeanwhile ? send(newest.current.document) : null;
  }

  function start(document: ContentDocument | null): Promise<Problem | null> {
    sending.current = send(document).finally(() => {
      sending.current = null;
    });
    return sending.current;
  }

  return {
    live,
    document,
    status,
    dismiss: () => setStatus({ kind: "idle" }),
    async save(edit: Edit): Promise<Problem | null> {
      const checked = documentSchema.safeParse(edit(newest.current.document));
      if (!checked.success) return fail(asIssue(checked.error.issues[0]?.message));
      show({ ...newest.current, document: checked.data });
      return sending.current ?? start(checked.data);
    },
    async restore(): Promise<Problem | null> {
      await sending.current;
      return start(null);
    },
  };
}
