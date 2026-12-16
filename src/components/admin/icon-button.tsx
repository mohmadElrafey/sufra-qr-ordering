import type { ReactNode } from "react";

export function IconButton(props: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  id?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      id={props.id}
      onClick={props.onClick}
      disabled={props.disabled}
      aria-label={props.label}
      title={props.label}
      className="grid size-11 shrink-0 place-items-center rounded-lg text-rim hover:bg-steel-100 disabled:opacity-30 disabled:hover:bg-transparent"
    >
      {props.children}
    </button>
  );
}
