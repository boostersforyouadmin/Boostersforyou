import sources from "../../data/art-sources.json";

type ArtFile = {
  path: string;
  url: string;
  note: string;
  overlay?: boolean;
};

export type RealArt = {
  name: string;
  hero: ArtFile | null;
  logo: ArtFile | null;
  wordmark: boolean;
  logoInArt?: boolean;
};

const games = sources.games as Record<string, RealArt>;

export function realArt(slug: string): RealArt {
  return (
    games[slug] ?? {
      name: slug,
      hero: null,
      logo: null,
      wordmark: true,
    }
  );
}
