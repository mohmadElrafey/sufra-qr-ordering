"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { signOut } from "@/client/admin-api";
import { CheckIcon, CloseIcon, OpenIcon } from "@/components/ui/icons";
import { LanguageSwitch } from "@/components/ui/language-switch";
import { useI18n } from "@/i18n/provider";
import type { SavedContent } from "@/shared/admin-protocol";
import { useAdminText } from "./admin-text";
import { FormDialog } from "./form-dialog";
import { MenuEditor } from "./menu-editor";
import { Facts, Overview } from "./overview";
import { ProblemText } from "./problem-text";
import { useContent, type ContentEditor } from "./use-content";

const HEADER_ITEM =
  "flex min-h-11 items-center gap-2 rounded-lg px-2 font-semibold hover:bg-enamel-shade";

export function Dashboard(props: { initial: SavedContent; ordersToday: number }) {
  const { pick } = useI18n();
  const t = useAdminText();
  const router = useRouter();
  const editor = useContent(props.initial);

  const leave = async () => {
    await signOut();
    router.refresh();
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b-2 border-ink">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 px-4 py-2 rtl:pt-4 sm:px-6">
          <h1 className="flex flex-wrap items-baseline gap-x-3 leading-none">
            <span className="font-display text-3xl text-tomato">{pick(editor.document.name)}</span>
            <span className="text-lg font-semibold">{t.title}</span>
          </h1>
          <div className="ms-auto flex flex-wrap items-center max-sm:-ms-2 max-sm:w-full">
            <a href="/" target="_blank" className={HEADER_ITEM}>
              {t.openSite}
              <OpenIcon className="size-4" />
            </a>
            <LanguageSwitch className="max-sm:ms-auto max-sm:px-2" />
            <button type="button" onClick={leave} className={HEADER_ITEM}>
              {t.signOut}
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto grid w-full max-w-6xl flex-1 content-start gap-x-12 gap-y-10 px-4 py-8 sm:px-6 lg:grid-cols-[20rem_1fr]">
        {editor.live.unreadable && (
          <p
            role="alert"
            className="rounded-lg bg-saffron-tint px-4 py-3 font-semibold lg:col-span-2"
          >
            {t.unreadable}
          </p>
        )}
        <div className="space-y-10">
          <Overview editor={editor} ordersToday={props.ordersToday} />
          <Facts editor={editor} />
        </div>
        <div className="space-y-12">
          <MenuEditor editor={editor} />
          <Restore editor={editor} />
        </div>
      </main>
      <StatusBar editor={editor} />
    </div>
  );
}

function Restore({ editor }: { editor: ContentEditor }) {
  const t = useAdminText();
  const [asking, setAsking] = useState(false);
  return (
    <section className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-ink pt-4">
      <p className="text-ink-soft">{t.confirm.restoreHint}</p>
      <button
        type="button"
        onClick={() => setAsking(true)}
        className="min-h-11 rounded-lg border-2 border-tomato px-4 font-bold text-tomato hover:bg-tomato-tint"
      >
        {t.confirm.restore}
      </button>
      {asking && (
        <FormDialog
          title={t.confirm.restoreTitle}
          action={t.confirm.restore}
          danger
          onSubmit={editor.restore}
          onClose={() => setAsking(false)}
        >
          <p>{t.confirm.restoreBody}</p>
        </FormDialog>
      )}
    </section>
  );
}

const LOOK = { saving: "bg-ink", saved: "bg-olive", failed: "bg-tomato" };

/** The last save, at the bottom of the window until it is dismissed or replaced by the next one. */
function StatusBar({ editor }: { editor: ContentEditor }) {
  const t = useAdminText();
  const { status } = editor;
  return (
    <div role="status" className="on-dark sticky bottom-0 z-10 font-semibold text-white">
      {status.kind !== "idle" && (
        <div className={LOOK[status.kind]}>
          <div className="mx-auto flex min-h-14 max-w-6xl flex-wrap items-center gap-x-3 px-4 py-1 sm:px-6">
            {status.kind === "saved" && <CheckIcon />}
            <p className="flex-1 py-2 leading-snug">
              {status.kind === "saving" && t.saving}
              {status.kind === "saved" && t.saved}
              {status.kind === "failed" && <ProblemText problem={status.problem} />}
            </p>
            {status.kind === "saved" && (
              <a
                href="/"
                target="_blank"
                className="flex min-h-11 items-center gap-2 rounded-lg border-2 border-white px-3 font-bold hover:bg-white/15"
              >
                {t.openSite}
                <OpenIcon className="size-4" />
              </a>
            )}
            {status.kind !== "saving" && (
              <button
                type="button"
                onClick={editor.dismiss}
                aria-label={t.dismiss}
                className="-me-2 grid size-11 place-items-center rounded-lg hover:bg-white/15"
              >
                <CloseIcon />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
