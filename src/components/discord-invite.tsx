export const discordInviteUrl = "https://discord.gg/zkJZgSggAW";

function DiscordMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 fill-current">
      <path d="M19.27 5.33A17.4 17.4 0 0 0 15.11 4l-.22.4a16.1 16.1 0 0 1 4.05 1.55 15.3 15.3 0 0 0-13.88 0A16.4 16.4 0 0 1 9.1 4.4L8.89 4a17.4 17.4 0 0 0-4.16 1.33C2.16 9.07 1.4 12.7 1.77 16.28A17.6 17.6 0 0 0 7.1 18.7l.52-.8a11.5 11.5 0 0 1-1.82-.87l.45-.35c3.5 1.62 7.28 1.62 10.74 0l.45.35c-.58.35-1.19.64-1.82.87l.52.8a17.6 17.6 0 0 0 5.33-2.42c.44-4.17-.74-7.76-3.2-10.95ZM8.52 14.27c-1.04 0-1.89-.96-1.89-2.13s.83-2.13 1.89-2.13 1.9.96 1.9 2.13-.84 2.13-1.9 2.13Zm6.96 0c-1.04 0-1.89-.96-1.89-2.13s.83-2.13 1.89-2.13 1.9.96 1.9 2.13-.84 2.13-1.9 2.13Z" />
    </svg>
  );
}

export function DiscordInvite({ className = "" }: { className?: string }) {
  return (
    <a
      href={discordInviteUrl}
      target="_blank"
      rel="noreferrer"
      className={`inline-flex h-11 items-center gap-2 rounded-xl border border-[#c4b5fd]/70 px-4 text-sm font-semibold text-[#c4b5fd] hover:bg-[rgba(139,92,246,0.14)] ${className}`}
    >
      <DiscordMark />
      Join our Discord
    </a>
  );
}
