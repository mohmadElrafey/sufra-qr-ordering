/** Isolated left-to-right, because "#" would otherwise jump to the wrong side in Arabic text. */
export function OrderNumber({ value, className = "" }: { value: number; className?: string }) {
  return (
    <bdi dir="ltr" className={`tabular ${className}`}>
      #{value}
    </bdi>
  );
}
