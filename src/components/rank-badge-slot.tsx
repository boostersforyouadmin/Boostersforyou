import Image from "next/image";

import { rankBadgeSrc } from "@/lib/rank-badges";

/** Rank badge art for the slider. Empty until that game's pictures are supplied. */
export function RankBadgeSlot({
  size = 60,
  label,
  gameSlug,
}: {
  size?: 24 | 60;
  label: string;
  gameSlug?: string;
}) {
  const src = rankBadgeSrc(gameSlug, label);
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center bg-transparent"
      style={{ width: size, height: size }}
      title={label}
      data-rank-badge-slot={label}
    >
      {src ? (
        <Image src={src} alt="" width={size} height={size} className="h-full w-full object-contain" />
      ) : null}
    </span>
  );
}
