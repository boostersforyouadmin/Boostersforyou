import { cn } from "cn";

const paths: Record<string, string> = {
  valorant: "M6 26 16 6l10 20M11 19h10",
  "league-of-legends": "M16 5 6 11v10l10 6 10-6V11L16 5Zm0 6v10M16 11 8 16m8-5 8 5",
  cs2: "M16 6v20M6 16h20M9 9l14 14M23 9 9 23",
  "marvel-rivals": "M16 4 19 13h9l-7 5 3 9-8-6-8 6 3-9-7-5h9L16 4Z",
  "dota-2": "M16 4 28 28H4L16 4Zm0 9v8M16 21h.01",
  "apex-legends": "M6 26 16 6l10 20H6Zm6-6h8",
  "call-of-duty": "M5 22 16 8l11 14M8 22h16M12 16h8",
  "world-of-warcraft": "M16 4a8 8 0 0 1 8 8c0 6-8 16-8 16S8 18 8 12a8 8 0 0 1 8-8Zm0 5v3m0 4h.01",
  "destiny-2": "M16 5c6 4 9 8 9 12a9 9 0 1 1-18 0c0-4 3-8 9-12Zm0 8v6",
  "overwatch-2": "M16 6a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-6 10h12M16 10v12",
};

export function GameMark({
  slug,
  className,
}: {
  slug: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn("size-8", className)}
    >
      <path
        d={paths[slug] ?? "M6 26 16 6l10 20"}
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
