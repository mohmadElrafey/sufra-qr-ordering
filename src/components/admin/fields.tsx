"use client";

import { useId } from "react";
import type { Locale, Text } from "@/domain/text";
import { useI18n } from "@/i18n/provider";
import { useAdminText } from "./admin-text";
import type { FieldIssues } from "./use-form";

const INPUT =
  "min-h-11 w-full rounded-lg border border-steel-500 bg-white px-3 aria-invalid:border-2 aria-invalid:border-tomato";

function Field(props: {
  label: string;
  /** Where the schema reports a problem with this field. */
  path: string;
  issues: FieldIssues;
  className?: string;
  children: (attributes: {
    id: string;
    "aria-invalid": boolean;
    "aria-describedby": string | undefined;
  }) => React.ReactNode;
}) {
  const id = useId();
  return (
    <div className={props.className}>
      <label htmlFor={id} className="mb-1 block font-semibold leading-snug">
        {props.label}
      </label>
      {props.children({
        id,
        "aria-invalid": props.issues[props.path] !== undefined,
        "aria-describedby": props.issues[props.path] && `${id}-issue`,
      })}
      <IssueText id={`${id}-issue`} path={props.path} issues={props.issues} />
    </div>
  );
}

export function IssueText(props: { id?: string; path: string; issues: FieldIssues }) {
  const t = useAdminText();
  const issue = props.issues[props.path];
  if (!issue) return null;
  return (
    <p id={props.id} className="mt-0.5 text-sm font-semibold leading-snug text-tomato">
      {t.issues[issue]}
    </p>
  );
}

/** The same text in both languages, the reader's own first. */
export function TextFields(props: {
  label: string;
  path: string;
  value: Text;
  maxLength: number;
  multiline?: boolean;
  issues: FieldIssues;
  onChange: (value: Text) => void;
}) {
  const { locale } = useI18n();
  const t = useAdminText();
  const languages: Locale[] = locale === "ar" ? ["ar", "en"] : ["en", "ar"];
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {languages.map((language) => (
        <Field
          key={language}
          label={`${props.label} ${t.inLanguage[language]}`}
          path={`${props.path}.${language}`}
          issues={props.issues}
        >
          {(attributes) => {
            const Input = props.multiline ? "textarea" : "input";
            return (
              <Input
                {...attributes}
                lang={language}
                dir={language === "ar" ? "rtl" : "ltr"}
                value={props.value[language]}
                maxLength={props.maxLength}
                autoComplete="off"
                rows={props.multiline ? 3 : undefined}
                onChange={(event: { target: { value: string } }) =>
                  props.onChange({ ...props.value, [language]: event.target.value })
                }
                className={`${INPUT} ${props.multiline ? "block py-2 leading-snug" : ""}`}
              />
            );
          }}
        </Field>
      ))}
    </div>
  );
}

export function NumberField(props: {
  label: string;
  path: string;
  value: string;
  issues: FieldIssues;
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <Field {...props}>
      {(attributes) => (
        <input
          {...attributes}
          inputMode="numeric"
          dir="ltr"
          autoComplete="off"
          value={props.value}
          maxLength={7}
          onChange={(event) => props.onChange(event.target.value)}
          className={`tabular ${INPUT} rtl:text-end`}
        />
      )}
    </Field>
  );
}

export function SelectField(props: {
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <Field label={props.label} path="" issues={{}}>
      {({ id }) => (
        <select
          id={id}
          value={props.value}
          onChange={(event) => props.onChange(event.target.value)}
          className={INPUT}
        >
          {props.options.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}

export function CheckField(props: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex min-h-11 items-start gap-3 py-2">
      <input
        type="checkbox"
        checked={props.checked}
        onChange={(event) => props.onChange(event.target.checked)}
        className="mt-0.5 size-5 shrink-0 accent-tomato"
      />
      <span className="leading-snug">
        <span className="font-semibold">{props.label}</span>
        {props.hint && <span className="block text-sm text-ink-soft">{props.hint}</span>}
      </span>
    </label>
  );
}
