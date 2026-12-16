"use client";

import { useId, useState } from "react";
import { DishArt } from "@/components/dishes";
import { addLine, roomFor, type Cart } from "@/domain/cart";
import { LIMITS } from "@/domain/limits";
import { fitChoices, type Choice, type MenuItem, type OptionGroup } from "@/domain/menu";
import { unitPrice } from "@/domain/pricing";
import { useI18n } from "@/i18n/provider";
import { Sheet } from "./sheet";
import { Stepper } from "./stepper";

export function ItemSheet(props: {
  item: MenuItem;
  /** The owner took it off the menu while this sheet was open. */
  offMenu: boolean;
  cart: Cart;
  soldOut: boolean;
  onAdd: (change: (cart: Cart) => Cart) => void;
  onClose: () => void;
}) {
  const { item, cart, soldOut, offMenu } = props;
  const { t, pick, format } = useI18n();
  const [chosen, setChosen] = useState<readonly string[]>([]);
  // Always valid for the dish as it is now, starting with the default of every required choice.
  const choices = fitChoices(item, chosen);
  const [note, setNote] = useState("");
  const [quantity, setQuantity] = useState(1);
  const noteId = useId();

  const line = { itemId: item.id, name: item.name, quantity, choices, note: note.trim() };
  const room = roomFor(cart, line);
  const fits = quantity <= room;
  const refusal = offMenu
    ? t.guest.offMenu
    : soldOut
      ? t.guest.soldOut
      : fits
        ? null
        : t.guest.cartFull;

  const toggle = (group: OptionGroup, choice: Choice) => {
    const others = group.choices.map((c) => c.id);
    if (group.kind === "one") {
      setChosen([...choices.filter((id) => !others.includes(id)), choice.id]);
    } else if (choices.includes(choice.id)) {
      setChosen(choices.filter((id) => id !== choice.id));
    } else {
      setChosen([...choices, choice.id]);
    }
  };

  return (
    <Sheet
      label={pick(item.name)}
      onClose={props.onClose}
      footer={
        <div>
          {refusal && (
            <p role="alert" className="pb-2 text-sm font-semibold text-tomato">
              {refusal}
            </p>
          )}
          <div className="flex gap-3">
            <Stepper
              name={pick(item.name)}
              value={quantity}
              canRemove={quantity > 1}
              canAdd={quantity < room}
              onChange={(by) => setQuantity((q) => q + by)}
            />
            <button
              type="button"
              disabled={refusal !== null}
              onClick={() => {
                props.onAdd((current) => addLine(current, line));
                props.onClose();
              }}
              className="on-dark flex min-h-12 flex-1 items-center justify-between gap-2 rounded-lg bg-tomato px-4 text-lg font-bold text-white hover:bg-tomato-deep disabled:bg-steel-500"
            >
              <span>{t.guest.add}</span>
              <span className="tabular">{format.price(unitPrice(item, choices) * quantity)}</span>
            </button>
          </div>
        </div>
      }
    >
      <DishArt art={item.art} className="mx-auto size-44" />
      <h3 className="mt-3 font-display text-3xl text-tomato">{pick(item.name)}</h3>
      {pick(item.description) && (
        <p className="font-menu text-xl leading-snug text-ink-soft">{pick(item.description)}</p>
      )}

      {item.options.map((group) => (
        <fieldset key={group.id} className="mt-5">
          <legend className="flex w-full items-baseline justify-between border-b-2 border-rim pb-1">
            <span className="text-lg font-bold">{pick(group.name)}</span>
            <span className="text-sm text-ink-soft">
              {group.kind === "one" ? t.guest.required : t.guest.optional}
            </span>
          </legend>
          {group.choices.map((choice) => (
            <label
              key={choice.id}
              className="flex min-h-11 items-center gap-3 border-b border-line has-focus-visible:bg-enamel-shade"
            >
              <input
                type={group.kind === "one" ? "radio" : "checkbox"}
                name={`${noteId}-${group.id}`}
                checked={choices.includes(choice.id)}
                onChange={() => toggle(group, choice)}
                className="size-5 accent-tomato"
              />
              <span className="flex-1 font-menu text-xl">{pick(choice.name)}</span>
              {choice.price > 0 && (
                <bdi dir="ltr" className="tabular font-semibold">
                  +{format.figure(choice.price)}
                </bdi>
              )}
            </label>
          ))}
        </fieldset>
      ))}

      <label htmlFor={noteId} className="mt-5 block text-lg font-bold">
        {t.guest.note}
      </label>
      <input
        id={noteId}
        value={note}
        onChange={(event) => setNote(event.target.value)}
        maxLength={LIMITS.noteLength}
        placeholder={t.guest.notePlaceholder}
        dir={note ? "auto" : undefined}
        autoComplete="off"
        className="mt-1 min-h-11 w-full rounded-lg border border-steel-500 bg-white px-3 font-menu text-xl placeholder:text-steel-500"
      />
    </Sheet>
  );
}
