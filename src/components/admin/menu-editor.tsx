"use client";

import { useEffect, useRef, useState } from "react";
import { DishArt } from "@/components/dishes";
import { DownIcon, EditIcon, EyeIcon, PlusIcon, TrashIcon, UpIcon } from "@/components/ui/icons";
import type { DocumentCategory, DocumentItem } from "@/domain/content";
import {
  moveCategory,
  moveItem,
  putCategory,
  putItem,
  removeCategory,
  removeItem,
} from "@/domain/edit-document";
import { useI18n } from "@/i18n/provider";
import { useAdminText } from "./admin-text";
import { CategoryForm } from "./category-form";
import { FormDialog } from "./form-dialog";
import { IconButton } from "./icon-button";
import { ItemForm } from "./item-form";
import type { ContentEditor } from "./use-content";

type Open =
  | { kind: "item"; item: DocumentItem | null; categoryId: string }
  | { kind: "category"; category: DocumentCategory | null }
  | { kind: "deleteItem"; item: DocumentItem }
  | { kind: "deleteCategory"; category: DocumentCategory };

const ADD =
  "flex min-h-11 items-center gap-2 rounded-lg px-3 font-bold text-rim hover:bg-enamel-shade";

export function MenuEditor({ editor }: { editor: ContentEditor }) {
  const { pick } = useI18n();
  const t = useAdminText();
  const [open, setOpen] = useState<Open | null>(null);
  const { document, save } = editor;
  const close = () => setOpen(null);

  return (
    <section aria-labelledby="menu">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex-1 basis-72">
          <h2 id="menu" className="text-2xl font-extrabold">
            {t.menu.title}
          </h2>
          <p className="text-ink-soft">{t.menu.hint}</p>
        </div>
        <button
          type="button"
          onClick={() => setOpen({ kind: "category", category: null })}
          className="on-dark flex min-h-11 items-center gap-2 rounded-lg bg-rim px-4 font-bold text-white hover:brightness-125"
        >
          <PlusIcon />
          {t.menu.addCategory}
        </button>
      </div>

      <div className="mt-4 space-y-8">
        {document.menu.map((category, i) => (
          <section key={category.id} aria-label={pick(category.name)}>
            <div className="flex flex-wrap items-center gap-x-3 border-b-2 border-ink">
              <h3
                className={`font-display text-2xl leading-tight ${category.hidden ? "text-ink-soft" : "text-tomato"}`}
              >
                {pick(category.name)}
              </h3>
              <span className="text-ink-soft">{t.menu.dishes(category.items.length)}</span>
              {category.hidden && <Badge>{t.menu.hidden}</Badge>}
              <RowActions
                id={category.id}
                name={pick(category.name)}
                hidden={category.hidden}
                place={i + 1}
                of={document.menu.length}
                onMove={(by) => save(moveCategory(category.id, by))}
                onToggle={() => save(putCategory(withToggled(category)))}
                onEdit={() => setOpen({ kind: "category", category })}
                onDelete={() => setOpen({ kind: "deleteCategory", category })}
              />
            </div>
            {category.items.length === 0 && (
              <p className="border-b border-line py-3 text-ink-soft">{t.menu.empty}</p>
            )}
            <ul>
              {category.items.map((item, j) => (
                <ItemRow key={item.id} item={item}>
                  <RowActions
                    id={item.id}
                    name={pick(item.name)}
                    hidden={item.hidden}
                    place={j + 1}
                    of={category.items.length}
                    onMove={(by) => save(moveItem(item.id, by))}
                    onToggle={() => save(putItem({ ...item, hidden: !item.hidden }, category.id))}
                    onEdit={() => setOpen({ kind: "item", item, categoryId: category.id })}
                    onDelete={() => setOpen({ kind: "deleteItem", item })}
                  />
                </ItemRow>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setOpen({ kind: "item", item: null, categoryId: category.id })}
              className={`mt-1 ${ADD}`}
            >
              <PlusIcon />
              {t.menu.addItem}
              <span className="sr-only">: {pick(category.name)}</span>
            </button>
          </section>
        ))}
      </div>

      {open?.kind === "item" && (
        <ItemForm {...open} categories={document.menu} save={save} onClose={close} />
      )}
      {open?.kind === "category" && <CategoryForm {...open} save={save} onClose={close} />}
      {open?.kind === "deleteItem" && (
        <FormDialog
          title={t.confirm.title(pick(open.item.name))}
          action={t.confirm.delete}
          danger
          onSubmit={() => save(removeItem(open.item.id))}
          onClose={close}
        >
          <p>{t.confirm.itemBody}</p>
        </FormDialog>
      )}
      {open?.kind === "deleteCategory" && (
        <FormDialog
          title={t.confirm.title(pick(open.category.name))}
          action={t.confirm.delete}
          danger
          onSubmit={() => save(removeCategory(open.category.id))}
          onClose={close}
        >
          <p>{t.confirm.categoryBody(open.category.items.length)}</p>
        </FormDialog>
      )}
    </section>
  );
}

const withToggled = ({ id, name, hidden }: DocumentCategory) => ({ id, name, hidden: !hidden });

function Badge({ children }: { children: string }) {
  return (
    <span className="rounded-sm bg-steel-200 px-1.5 text-sm font-bold leading-6">{children}</span>
  );
}

function ItemRow({ item, children }: { item: DocumentItem; children: React.ReactNode }) {
  const { pick, format } = useI18n();
  const t = useAdminText();
  const choices = item.options.flatMap((g) => g.choices).length;
  return (
    <li className="flex flex-wrap items-center gap-x-3 border-b border-line py-1.5">
      <DishArt
        art={item.art}
        className={`size-12 shrink-0 ${item.hidden ? "opacity-40 grayscale" : ""}`}
      />
      <div className="min-w-0 flex-1 basis-40 leading-snug">
        <p className={`text-lg font-semibold ${item.hidden ? "text-ink-soft" : ""}`}>
          {pick(item.name)}
        </p>
        <p className="flex flex-wrap items-center gap-x-2 text-ink-soft">
          <span className="tabular">{format.price(item.price)}</span>
          {choices > 0 && <span>{t.menu.options(choices)}</span>}
          {item.hidden && <Badge>{t.menu.hidden}</Badge>}
          {item.soldOut && <Badge>{t.menu.soldOut}</Badge>}
        </p>
      </div>
      {children}
    </li>
  );
}

function RowActions(props: {
  id: string;
  name: string;
  hidden: boolean;
  place: number;
  of: number;
  onMove: (by: 1 | -1) => void;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { id, name, place, of } = props;
  const t = useAdminText();
  const [moved, setMoved] = useState<"up" | "down" | null>(null);
  const buttons = useRef<HTMLDivElement>(null);

  // Keeps the keyboard on the row that moved. At the end of the list the pressed button is disabled,
  // so the other one takes over.
  useEffect(() => {
    if (!moved) return;
    const [up, down] = buttons.current?.querySelectorAll("button") ?? [];
    const pressed = moved === "up" ? up : down;
    (pressed?.disabled ? (moved === "up" ? down : up) : pressed)?.focus();
  }, [moved, place]);

  const move = (direction: "up" | "down") => {
    setMoved(direction);
    props.onMove(direction === "up" ? -1 : 1);
  };

  return (
    <div
      ref={buttons}
      onBlur={() => setMoved(null)}
      className="ms-auto flex max-sm:w-full max-sm:justify-end"
      data-row={id}
    >
      <IconButton label={t.menu.up(name)} disabled={place === 1} onClick={() => move("up")}>
        <UpIcon />
      </IconButton>
      <IconButton label={t.menu.down(name)} disabled={place === of} onClick={() => move("down")}>
        <DownIcon />
      </IconButton>
      <IconButton
        label={props.hidden ? t.menu.show(name) : t.menu.hide(name)}
        onClick={props.onToggle}
      >
        <EyeIcon open={!props.hidden} />
      </IconButton>
      <IconButton label={t.menu.edit(name)} onClick={props.onEdit}>
        <EditIcon />
      </IconButton>
      <IconButton label={t.menu.delete(name)} onClick={props.onDelete}>
        <TrashIcon />
      </IconButton>
      <span role="status" className="sr-only">
        {moved && t.menu.moved(name, place, of)}
      </span>
    </div>
  );
}
