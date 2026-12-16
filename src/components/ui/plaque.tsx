/** The enamel number sign of a table. The word "table" is read out, not shown. */
export function Plaque({
  number,
  label,
  className = "",
}: {
  number: number;
  label: string;
  className?: string;
}) {
  return (
    <span className={`plaque inline-grid place-items-center font-bold leading-none ${className}`}>
      <span aria-hidden="true">{number}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}
