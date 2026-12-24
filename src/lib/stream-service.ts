import { createHash, timingSafeEqual } from "node:crypto";

export type StreamPlatform = "twitch" | "kick" | "youtube";

export type StreamBooster = {
  id: string;
  name: string;
  platform: StreamPlatform;
  url: string;
  watchCode: string;
};

export type PublicStreamBooster = {
  id: string;
  name: string;
  platform: StreamPlatform;
};

export function hashWatchCode(code: string) {
  return createHash("sha256").update(`bfy-watch:${code.trim()}`).digest("hex");
}

export function codesMatch(saved: string, offered: string) {
  const left = Buffer.from(hashWatchCode(saved));
  const right = Buffer.from(hashWatchCode(offered));
  return left.length === right.length && timingSafeEqual(left, right);
}

export function parseStreamUrl(raw: string): { platform: StreamPlatform; url: string; embed: string } | null {
  const text = raw.trim();
  if (!text) return null;
  let url: URL;
  try {
    url = new URL(text.startsWith("http") ? text : `https://${text}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\./, "").toLowerCase();
  if (host === "twitch.tv" || host === "m.twitch.tv") {
    const channel = url.pathname.split("/").filter(Boolean)[0];
    if (!channel || /^(videos|directory|downloads)$/i.test(channel)) return null;
    return { platform: "twitch", url: `https://www.twitch.tv/${channel}`, embed: `twitch:${channel}` };
  }
  if (host === "kick.com") {
    const channel = url.pathname.split("/").filter(Boolean)[0];
    if (!channel) return null;
    return { platform: "kick", url: `https://kick.com/${channel}`, embed: `kick:${channel}` };
  }
  if (host === "youtube.com" || host === "youtu.be" || host === "m.youtube.com") {
    return { platform: "youtube", url: url.toString(), embed: youtubeEmbed(url) };
  }
  return null;
}

function youtubeEmbed(url: URL) {
  if (url.hostname.replace(/^www\./, "") === "youtu.be") {
    const id = url.pathname.split("/").filter(Boolean)[0];
    return id ? `youtube:${id}` : "youtube:";
  }
  const live = url.pathname.match(/\/(?:live|embed|shorts)\/([^/?]+)/);
  if (live?.[1]) return `youtube:${live[1]}`;
  const video = url.searchParams.get("v");
  if (video) return `youtube:${video}`;
  const channel = url.pathname.split("/").filter(Boolean);
  if (channel[0] === "channel" && channel[1]) return `youtube-channel:${channel[1]}`;
  if (channel[0]?.startsWith("@")) return `youtube-handle:${channel[0]}`;
  return "youtube:";
}

export function embedSrc(embed: string, parentHost: string) {
  const [kind, id] = embed.split(":");
  if (kind === "twitch" && id) return `https://player.twitch.tv/?channel=${encodeURIComponent(id)}&parent=${encodeURIComponent(parentHost)}&autoplay=false&muted=true`;
  if (kind === "kick" && id) return `https://player.kick.com/${encodeURIComponent(id)}?autoplay=false`;
  if (kind === "youtube" && id) return `https://www.youtube.com/embed/${encodeURIComponent(id)}?autoplay=0`;
  if (kind === "youtube-channel" && id) return `https://www.youtube.com/embed/live_stream?channel=${encodeURIComponent(id)}&autoplay=0`;
  return null;
}

export function cleanStreamBoosters(input: unknown): StreamBooster[] {
  if (!Array.isArray(input)) return [];
  const rows: StreamBooster[] = [];
  for (const item of input) {
    if (!item || typeof item !== "object") continue;
    const row = item as Partial<StreamBooster>;
    const parsed = parseStreamUrl(typeof row.url === "string" ? row.url : "");
    const name = typeof row.name === "string" ? row.name.trim() : "";
    const watchCode = typeof row.watchCode === "string" ? row.watchCode.trim() : "";
    if (!parsed || name.length < 2 || watchCode.length < 4) continue;
    rows.push({
      id: typeof row.id === "string" && row.id ? row.id : crypto.randomUUID(),
      name: name.slice(0, 80),
      platform: parsed.platform,
      url: parsed.url,
      watchCode: watchCode.slice(0, 64),
    });
    if (rows.length >= 8) break;
  }
  return rows;
}

export function publicStreamBoosters(boosters: StreamBooster[] | undefined): PublicStreamBooster[] {
  return (boosters ?? []).map((item) => ({ id: item.id, name: item.name, platform: item.platform }));
}
