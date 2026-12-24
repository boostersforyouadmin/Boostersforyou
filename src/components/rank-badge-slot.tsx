/** Empty slot reserved for the owner's rank badge art. No placeholder pictures. */
export function RankBadgeSlot({ size = 60, label }: { size?: 24 | 60; label: string }) {
  return (
    <span
      className="inline-block shrink-0"
      style={{ width: size, height: size }}
      aria-hidden="true"
      title={label}
      data-rank-badge-slot={label}
    />
  );
}
