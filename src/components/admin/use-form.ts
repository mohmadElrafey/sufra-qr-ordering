"use client";

import { useState } from "react";
import type { z } from "zod";
import { ISSUES, type Issue } from "@/shared/content-schema";

/** What is wrong, by the path of the field, such as `options.0.name.en`. */
export type FieldIssues = Readonly<Record<string, Issue | undefined>>;

/**
 * A form as it is being typed. Numbers stay text until `toValue`, and the schema that guards the
 * server also marks the fields. Marks appear after the first attempt to save and then follow along.
 */
export function useForm<Draft, Value>(options: {
  initial: () => Draft;
  toValue: (draft: Draft) => unknown;
  schema: z.ZodType<Value>;
}) {
  const [initial] = useState(options.initial);
  const [draft, setDraft] = useState(initial);
  const [attempted, setAttempted] = useState(false);
  const checked = options.schema.safeParse(options.toValue(draft));

  const issues: Record<string, Issue> = {};
  if (attempted && !checked.success) {
    for (const { path, message } of checked.error.issues) {
      issues[path.join(".")] ??= ISSUES.find((issue) => issue === message) ?? "other";
    }
  }

  return {
    draft,
    setDraft,
    issues: issues as FieldIssues,
    dirty: JSON.stringify(draft) !== JSON.stringify(initial),
    /** The finished value, or null after marking what is wrong. */
    finish(): Value | null {
      setAttempted(true);
      return checked.success ? checked.data : null;
    },
  };
}
