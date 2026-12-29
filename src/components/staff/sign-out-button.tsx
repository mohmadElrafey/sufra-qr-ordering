"use client";

import { useState } from "react";
import { staffSignOut } from "@/client/staff-api";
import { useI18n } from "@/i18n/provider";

export function SignOutButton({ className }: { className: string }) {
  const { t } = useI18n();
  const [leaving, setLeaving] = useState(false);

  const leave = async () => {
    setLeaving(true);
    await staffSignOut();
    // A full load: the server answers with the sign-in form, and nothing of the screen stays in memory.
    window.location.reload();
  };

  return (
    <button type="button" onClick={leave} disabled={leaving} className={className}>
      {t.staff.signOut}
    </button>
  );
}
