"use client";

import { newId } from "@/client/ids";
import { PlusIcon, TrashIcon, UpIcon } from "@/components/ui/icons";
import { moveIn } from "@/domain/edit-document";
import type { Choice, OptionGroup } from "@/domain/menu";
import { CONTENT_LIMITS } from "@/shared/content-schema";
import { useAdminText } from "./admin-text";
import { IssueText, NumberField, SelectField, TextFields } from "./fields";
import { IconButton } from "./icon-button";
import type { FieldIssues } from "./use-form";

export type ChoiceDraft = Omit<Choice, "price"> & { price: string };
export type GroupDraft = Omit<OptionGroup, "choices"> & { choices: readonly ChoiceDraft[] };

const newChoice = (): ChoiceDraft => ({ id: newId(), name: { en: "", ar: "" }, price: "0" });
const newGroup = (): GroupDraft => ({
  id: newId(),
  kind: "many",
  name: { en: "", ar: "" },
  choices: [newChoice()],
});

const ADD =
  "flex min-h-11 items-center gap-2 rounded-lg border-2 border-rim px-3 font-bold text-rim hover:bg-enamel-shade";

/** Replaces one entry of a list. */
const withEntry = <T extends { id: string }>(list: readonly T[], entry: T) =>
  list.map((other) => (other.id === entry.id ? entry : other));

export function OptionFields(props: {
  groups: readonly GroupDraft[];
  issues: FieldIssues;
  onChange: (groups: readonly GroupDraft[]) => void;
}) {
  const { groups, issues, onChange } = props;
  const t = useAdminText();
  return (
    <section aria-label={t.item.options}>
      <h3 className="border-b-2 border-rim pb-1 text-lg font-bold">{t.item.options}</h3>
      <IssueText path="options" issues={issues} />
      {groups.map((group, i) => (
        <fieldset key={group.id} className="mt-3 rounded-lg bg-enamel-shade p-3">
          <legend className="sr-only">{t.item.group(i + 1)}</legend>
          <RowHead
            name={t.item.group(i + 1)}
            first={i === 0}
            onUp={() => onChange(moveIn(groups, group.id, -1))}
            onDelete={() => onChange(groups.filter((g) => g.id !== group.id))}
          />
          <GroupFields
            group={group}
            path={`options.${i}`}
            issues={issues}
            onChange={(changed) => onChange(withEntry(groups, changed))}
          />
        </fieldset>
      ))}
      {groups.length < CONTENT_LIMITS.groupsPerItem && (
        <button
          type="button"
          onClick={() => onChange([...groups, newGroup()])}
          className={`mt-3 ${ADD}`}
        >
          <PlusIcon />
          {t.item.addGroup}
        </button>
      )}
    </section>
  );
}

function GroupFields(props: {
  group: GroupDraft;
  path: string;
  issues: FieldIssues;
  onChange: (group: GroupDraft) => void;
}) {
  const { group, path, issues, onChange } = props;
  const { choices } = group;
  const t = useAdminText();
  const setChoices = (next: readonly ChoiceDraft[]) => onChange({ ...group, choices: next });
  return (
    <div className="space-y-3">
      <div>
        <SelectField
          label={t.item.kind}
          value={group.kind}
          options={[
            { value: "one", label: t.item.one },
            { value: "many", label: t.item.many },
          ]}
          onChange={(kind) => onChange({ ...group, kind: kind === "one" ? "one" : "many" })}
        />
        {group.kind === "one" && <p className="text-sm text-ink-soft">{t.item.oneHint}</p>}
      </div>
      <TextFields
        label={t.item.groupName}
        path={`${path}.name`}
        value={group.name}
        maxLength={CONTENT_LIMITS.nameLength}
        issues={issues}
        onChange={(name) => onChange({ ...group, name })}
      />
      {choices.map((choice, i) => (
        <fieldset key={choice.id} className="border-t border-steel-300 pt-2">
          <legend className="sr-only">{t.item.choice(i + 1)}</legend>
          <RowHead
            name={t.item.choice(i + 1)}
            first={i === 0}
            onUp={() => setChoices(moveIn(choices, choice.id, -1))}
            onDelete={() => setChoices(choices.filter((c) => c.id !== choice.id))}
          />
          <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
            <TextFields
              label={t.item.name}
              path={`${path}.choices.${i}.name`}
              value={choice.name}
              maxLength={CONTENT_LIMITS.nameLength}
              issues={issues}
              onChange={(name) => setChoices(withEntry(choices, { ...choice, name }))}
            />
            <NumberField
              label={t.item.extra}
              path={`${path}.choices.${i}.price`}
              value={choice.price}
              issues={issues}
              onChange={(price) => setChoices(withEntry(choices, { ...choice, price }))}
            />
          </div>
        </fieldset>
      ))}
      <IssueText path={`${path}.choices`} issues={issues} />
      <button type="button" onClick={() => setChoices([...choices, newChoice()])} className={ADD}>
        <PlusIcon />
        {t.item.addChoice}
      </button>
    </div>
  );
}

function RowHead(props: { name: string; first: boolean; onUp: () => void; onDelete: () => void }) {
  const t = useAdminText();
  return (
    <div className="flex items-center">
      <span aria-hidden="true" className="me-auto font-bold text-rim">
        {props.name}
      </span>
      {!props.first && (
        <IconButton label={t.menu.up(props.name)} onClick={props.onUp}>
          <UpIcon />
        </IconButton>
      )}
      <IconButton label={t.menu.delete(props.name)} onClick={props.onDelete}>
        <TrashIcon />
      </IconButton>
    </div>
  );
}
