"use client";

import { newId } from "@/client/ids";
import { parseWhole } from "@/client/whole-number";
import { DishArt } from "@/components/dishes";
import { ART, type Art } from "@/domain/art";
import type { DocumentCategory, DocumentItem } from "@/domain/content";
import { DEFAULT_DOCUMENT } from "@/domain/default-content";
import { putItem, type Edit } from "@/domain/edit-document";
import { findItem } from "@/domain/menu";
import { useI18n } from "@/i18n/provider";
import { CONTENT_LIMITS, itemSchema } from "@/shared/content-schema";
import { useAdminText } from "./admin-text";
import { CheckField, NumberField, SelectField, TextFields } from "./fields";
import { FormDialog } from "./form-dialog";
import { OptionFields, type GroupDraft } from "./option-fields";
import type { Problem } from "./use-content";
import { useForm } from "./use-form";

const inPounds = (piastres: number) => String(piastres / 100);
const toPiastres = (pounds: string) => parseWhole(pounds) * 100;

type Draft = Omit<DocumentItem, "price" | "options"> & {
  price: string;
  options: readonly GroupDraft[];
  categoryId: string;
};

const blank = (): Omit<Draft, "categoryId"> => ({
  id: newId(),
  name: { en: "", ar: "" },
  description: { en: "", ar: "" },
  price: "",
  art: "plate",
  soldOut: false,
  hidden: false,
  options: [],
});

const toDraft = (item: DocumentItem): Omit<Draft, "categoryId"> => ({
  ...item,
  price: inPounds(item.price),
  options: item.options.map((group) => ({
    ...group,
    choices: group.choices.map((choice) => ({ ...choice, price: inPounds(choice.price) })),
  })),
});

const toValue = (draft: Draft) => ({
  ...draft,
  price: toPiastres(draft.price),
  options: draft.options.map((group) => ({
    ...group,
    choices: group.choices.map((choice) => ({ ...choice, price: toPiastres(choice.price) })),
  })),
});

export function ItemForm(props: {
  /** Null to add a new one. */
  item: DocumentItem | null;
  categoryId: string;
  categories: readonly DocumentCategory[];
  save: (edit: Edit) => Promise<Problem | null>;
  onClose: () => void;
}) {
  const { item, categories } = props;
  const { pick } = useI18n();
  const t = useAdminText();
  const { draft, setDraft, issues, dirty, finish } = useForm({
    initial: (): Draft => ({
      ...(item ? toDraft(item) : blank()),
      categoryId: props.categoryId,
    }),
    toValue,
    schema: itemSchema,
  });
  // The section can be deleted in another window while this one is open.
  const category = categories.find((c) => c.id === draft.categoryId) ?? categories[0];
  const change = (part: Partial<Draft>) => setDraft({ ...draft, ...part });

  const submit = async () => {
    const value = finish();
    return value && category ? props.save(putItem(value, category.id)) : "fix_fields";
  };

  return (
    <FormDialog
      title={item ? t.menu.editItem : t.menu.newItem}
      action={t.save}
      dirty={dirty}
      issues={issues}
      onSubmit={submit}
      onClose={props.onClose}
      className="max-w-3xl"
    >
      <div className="space-y-4">
        <TextFields
          label={t.item.name}
          path="name"
          value={draft.name}
          maxLength={CONTENT_LIMITS.nameLength}
          issues={issues}
          onChange={(name) => change({ name })}
        />
        <TextFields
          label={t.item.description}
          path="description"
          value={draft.description}
          maxLength={CONTENT_LIMITS.descriptionLength}
          multiline
          issues={issues}
          onChange={(description) => change({ description })}
        />
        <div className="grid grid-cols-2 gap-3">
          <NumberField
            label={t.item.price}
            path="price"
            value={draft.price}
            issues={issues}
            onChange={(price) => change({ price })}
          />
          <SelectField
            label={t.item.category}
            value={category?.id ?? ""}
            options={categories.map((c) => ({ value: c.id, label: pick(c.name) }))}
            onChange={(categoryId) => change({ categoryId })}
          />
        </div>
        <div className="grid sm:grid-cols-2 sm:gap-3">
          <CheckField
            label={t.item.soldOut}
            hint={t.item.soldOutHint}
            checked={draft.soldOut}
            onChange={(soldOut) => change({ soldOut })}
          />
          <CheckField
            label={t.item.hidden}
            checked={draft.hidden}
            onChange={(hidden) => change({ hidden })}
          />
        </div>
        <ArtPicker value={draft.art} onChange={(art) => change({ art })} />
        <OptionFields
          groups={draft.options}
          issues={issues}
          onChange={(options) => change({ options })}
        />
      </div>
    </FormDialog>
  );
}

/** Every drawing was made for a dish of the original menu, so that is what it is called. */
function ArtPicker({ value, onChange }: { value: Art; onChange: (art: Art) => void }) {
  const { pick } = useI18n();
  const t = useAdminText();
  const nameOf = (art: Art) => {
    const original = findItem(DEFAULT_DOCUMENT.menu, art);
    return original ? pick(original.name) : t.item.plainArt;
  };
  return (
    <fieldset>
      <legend className="flex w-full items-baseline justify-between gap-3 border-b-2 border-rim pb-1">
        <span className="text-lg font-bold">{t.item.art}</span>
        <span className="text-ink-soft">{nameOf(value)}</span>
      </legend>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {ART.map((art) => (
          <label
            key={art}
            title={nameOf(art)}
            className="rounded-lg p-1 hover:bg-enamel-shade has-checked:bg-saffron has-focus-visible:outline-3 has-focus-visible:outline-rim"
          >
            <input
              type="radio"
              name="art"
              value={art}
              checked={art === value}
              onChange={() => onChange(art)}
              aria-label={nameOf(art)}
              className="sr-only"
            />
            <DishArt art={art} className="size-12" />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
