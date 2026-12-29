"use client";

import { useState } from "react";
import { EditIcon } from "@/components/ui/icons";
import { useI18n } from "@/i18n/provider";
import { useAdminText } from "./admin-text";
import { FactsForm, WAITS } from "./facts-form";
import type { ContentEditor } from "./use-content";

function Row({ name, value }: { name: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-line py-1.5">
      <dt className="text-ink-soft">{name}</dt>
      <dd className="tabular text-end text-lg font-bold leading-snug">{value}</dd>
    </div>
  );
}

/** What guests see at this moment, counted from the content itself. */
export function Overview({ editor, ordersToday }: { editor: ContentEditor; ordersToday: number }) {
  const { format } = useI18n();
  const t = useAdminText();
  const { menu } = editor.document;
  const items = menu.flatMap((c) =>
    c.items.map((item) => ({ ...item, hidden: item.hidden || c.hidden })),
  );
  const visible = items.filter((i) => !i.hidden);
  const { savedAt } = editor.live;
  return (
    <section aria-labelledby="overview">
      <h2 id="overview" className="text-2xl font-extrabold">
        {t.overview.title}
      </h2>
      <dl className="mt-2 border-t-2 border-ink">
        <div className="border-b border-line py-2">
          <dt className="text-ink-soft">{t.overview.dishes}</dt>
          <dd className="tabular text-4xl font-extrabold leading-tight">{visible.length}</dd>
        </div>
        <Row name={t.overview.soldOut} value={String(visible.filter((i) => i.soldOut).length)} />
        <Row name={t.overview.hidden} value={String(items.length - visible.length)} />
        <Row name={t.overview.ordersToday} value={String(ordersToday)} />
        <Row
          name={t.overview.savedAt}
          value={savedAt === null ? t.overview.never : format.moment(savedAt)}
        />
      </dl>
    </section>
  );
}

export function Facts({ editor }: { editor: ContentEditor }) {
  const { pick } = useI18n();
  const t = useAdminText();
  const [editing, setEditing] = useState(false);
  const { name, tables, vatPercent, waits } = editor.document;
  return (
    <section aria-labelledby="facts">
      <div className="flex items-center justify-between gap-3 border-b-2 border-ink">
        <h2 id="facts" className="text-2xl font-extrabold">
          {t.facts.title}
        </h2>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="flex min-h-11 items-center gap-2 rounded-lg px-2 font-bold text-rim hover:bg-enamel-shade"
        >
          <EditIcon />
          {t.facts.edit}
        </button>
      </div>
      <dl>
        <Row name={t.facts.name} value={pick(name)} />
        <Row name={t.facts.tables} value={String(tables)} />
        <Row name={t.facts.vat} value={`${vatPercent}%`} />
        {WAITS.map((status) => (
          <Row
            key={status}
            name={t.facts.waitNames[status]}
            value={t.facts.range(waits[status].soon, waits[status].late)}
          />
        ))}
      </dl>
      {editing && (
        <FactsForm
          document={editor.document}
          save={editor.save}
          onClose={() => setEditing(false)}
        />
      )}
    </section>
  );
}
