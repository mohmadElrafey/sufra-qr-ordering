"use client";

import { parseWhole } from "@/client/whole-number";
import type { Edit } from "@/domain/edit-document";
import type { ContentDocument } from "@/domain/content";
import { CONTENT_LIMITS, factsSchema } from "@/shared/content-schema";
import { useAdminText } from "./admin-text";
import { NumberField, TextFields } from "./fields";
import { FormDialog } from "./form-dialog";
import type { Problem } from "./use-content";
import { useForm } from "./use-form";

export const WAITS = ["new", "preparing", "ready"] as const;

const toDraft = ({ name, tables, vatPercent, waits }: ContentDocument) => {
  const wait = (status: (typeof WAITS)[number]) => ({
    soon: String(waits[status].soon),
    late: String(waits[status].late),
  });
  return {
    name,
    tables: String(tables),
    vatPercent: String(vatPercent),
    waits: { new: wait("new"), preparing: wait("preparing"), ready: wait("ready") },
  };
};
type Draft = ReturnType<typeof toDraft>;

const toValue = ({ name, tables, vatPercent, waits }: Draft) => {
  const wait = (status: (typeof WAITS)[number]) => ({
    soon: parseWhole(waits[status].soon),
    late: parseWhole(waits[status].late),
  });
  return {
    name,
    tables: parseWhole(tables),
    vatPercent: parseWhole(vatPercent),
    waits: { new: wait("new"), preparing: wait("preparing"), ready: wait("ready") },
  };
};

export function FactsForm(props: {
  document: ContentDocument;
  save: (edit: Edit) => Promise<Problem | null>;
  onClose: () => void;
}) {
  const t = useAdminText();
  const { draft, setDraft, issues, dirty, finish } = useForm({
    initial: () => toDraft(props.document),
    toValue,
    schema: factsSchema,
  });

  const submit = async () => {
    const facts = finish();
    return facts ? props.save((document) => ({ ...document, ...facts })) : "fix_fields";
  };

  return (
    <FormDialog
      title={t.facts.edit}
      action={t.save}
      dirty={dirty}
      issues={issues}
      onSubmit={submit}
      onClose={props.onClose}
      className="max-w-xl"
    >
      <div className="space-y-4">
        <TextFields
          label={t.facts.name}
          path="name"
          value={draft.name}
          maxLength={CONTENT_LIMITS.nameLength}
          issues={issues}
          onChange={(name) => setDraft({ ...draft, name })}
        />
        <div className="grid grid-cols-2 gap-3">
          <NumberField
            label={t.facts.tables}
            path="tables"
            value={draft.tables}
            issues={issues}
            onChange={(tables) => setDraft({ ...draft, tables })}
          />
          <NumberField
            label={t.facts.vatField}
            path="vatPercent"
            value={draft.vatPercent}
            issues={issues}
            onChange={(vatPercent) => setDraft({ ...draft, vatPercent })}
          />
        </div>
        <fieldset>
          <legend className="text-lg font-bold">{t.facts.waits}</legend>
          <p className="text-ink-soft">{t.facts.waitsHint}</p>
          {WAITS.map((status) => (
            <fieldset key={status} className="mt-3 border-t border-line pt-2">
              <legend className="float-start mb-1 w-full font-semibold text-rim">
                {t.facts.waitNames[status]}
              </legend>
              <div className="clear-both grid grid-cols-2 gap-3">
                {(["soon", "late"] as const).map((level) => (
                  <NumberField
                    key={level}
                    label={t.facts[level]}
                    path={`waits.${status}.${level}`}
                    value={draft.waits[status][level]}
                    issues={issues}
                    onChange={(minutes) => {
                      const wait = { ...draft.waits[status], [level]: minutes };
                      setDraft({ ...draft, waits: { ...draft.waits, [status]: wait } });
                    }}
                  />
                ))}
              </div>
            </fieldset>
          ))}
        </fieldset>
      </div>
    </FormDialog>
  );
}
