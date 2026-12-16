"use client";

import { newId } from "@/client/ids";
import type { DocumentCategory } from "@/domain/content";
import { putCategory, type Edit } from "@/domain/edit-document";
import { categorySchema, CONTENT_LIMITS } from "@/shared/content-schema";
import { useAdminText } from "./admin-text";
import { CheckField, TextFields } from "./fields";
import { FormDialog } from "./form-dialog";
import type { Problem } from "./use-content";
import { useForm } from "./use-form";

const schema = categorySchema.omit({ items: true });

export function CategoryForm(props: {
  /** Null to add a new one. */
  category: DocumentCategory | null;
  save: (edit: Edit) => Promise<Problem | null>;
  onClose: () => void;
}) {
  const { category } = props;
  const t = useAdminText();
  const { draft, setDraft, issues, dirty, finish } = useForm({
    initial: () => ({
      id: category?.id ?? newId(),
      name: category?.name ?? { en: "", ar: "" },
      hidden: category?.hidden ?? false,
    }),
    toValue: (draft) => draft,
    schema,
  });

  const submit = async () => {
    const value = finish();
    return value ? props.save(putCategory(value)) : "fix_fields";
  };

  return (
    <FormDialog
      title={category ? t.menu.editCategory : t.menu.newCategory}
      action={t.save}
      dirty={dirty}
      issues={issues}
      onSubmit={submit}
      onClose={props.onClose}
    >
      <TextFields
        label={t.item.name}
        path="name"
        value={draft.name}
        maxLength={CONTENT_LIMITS.nameLength}
        issues={issues}
        onChange={(name) => setDraft({ ...draft, name })}
      />
      <div className="mt-3">
        <CheckField
          label={t.item.hidden}
          checked={draft.hidden}
          onChange={(hidden) => setDraft({ ...draft, hidden })}
        />
      </div>
    </FormDialog>
  );
}
