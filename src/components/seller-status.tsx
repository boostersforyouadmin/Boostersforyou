import type { PresenceStatus } from "@/lib/marketplace-config";

export function SellerStatus({ presence, lastSeenLabel }: { presence: PresenceStatus; lastSeenLabel: string | null }) {
  const dot = presence === "online" ? "bg-emerald-400" : presence === "away" ? "bg-amber-400" : "bg-[#8b98a5]";
  const label = presence === "online" ? "Online" : presence === "away" ? "Away" : lastSeenLabel ? `Last seen ${lastSeenLabel}` : "Offline";
  return (
    <span className="inline-flex items-center gap-1 text-xs text-[#c5ced6]">
      <span className={`size-1.5 rounded-full ${dot}`} aria-hidden="true" />
      {label}
    </span>
  );
}
