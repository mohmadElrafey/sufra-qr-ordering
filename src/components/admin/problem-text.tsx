"use client";

import { ISSUES } from "@/shared/content-schema";
import { useAdminText } from "./admin-text";
import type { Problem } from "./use-content";

const isIssue = (problem: Problem): problem is (typeof ISSUES)[number] =>
  (ISSUES as readonly string[]).includes(problem);

export function ProblemText({ problem }: { problem: Problem }) {
  const t = useAdminText();
  return (
    <>
      {isIssue(problem) ? t.issues[problem] : t.problems[problem]}
      {problem === "signed_out" && (
        <>
          {" "}
          <a href="/admin" target="_blank" className="underline underline-offset-4">
            {t.signInAgain}
          </a>
        </>
      )}
    </>
  );
}
