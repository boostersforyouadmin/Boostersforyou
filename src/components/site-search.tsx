"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Clock, Search, TrendingUp, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import type { GameHit } from "@/lib/buyer-market";
import { games as catalogue } from "@/lib/catalog";
import { gameMatchesQuery } from "@/lib/game-aliases";
import { supportedCategories, type CategoryId } from "@/lib/game-schemas";
import { realArt } from "@/lib/real-art";
import {
  clearRecentSearches,
  getRecentSearchesServerSnapshot,
  getRecentSearchesSnapshot,
  rememberRecentSearch,
  removeRecentSearch,
  subscribeRecentSearches,
} from "@/lib/recent-searches";

const categoryPills: { id: CategoryId; label: string }[] = [
  { id: "boosting", label: "Boosting" },
  { id: "accounts", label: "Accounts" },
  { id: "currency", label: "Currency" },
  { id: "coaching", label: "Coaching" },
];

const popularSearches = ["path of exile 2", "wow forever", "valorant", "apex legends", "league of legends"];

export function SiteSearch({ autoFocus = false, onNavigate }: { autoFocus?: boolean; onNavigate?: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<GameHit[] | null>(null);
  const recentJson = useSyncExternalStore(subscribeRecentSearches, getRecentSearchesSnapshot, getRecentSearchesServerSnapshot);
  const recent = useMemo(() => JSON.parse(recentJson) as string[], [recentJson]);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const needle = query.trim();
    if (!needle) return;
    let cancelled = false;
    const handle = window.setTimeout(() => {
      void fetch(`/api/market?q=${encodeURIComponent(needle)}`)
        .then((response) => response.json())
        .then((body) => {
          if (!cancelled) setResults(body.games ?? []);
        })
        .catch(() => {
          if (!cancelled) setResults([]);
        });
    }, 180);
    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [query]);

  useEffect(() => {
    function close(event: MouseEvent) {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  function remember(term: string) {
    rememberRecentSearch(term);
  }

  function updateQuery(next: string) {
    setQuery(next);
    setOpen(true);
    setResults(null);
  }

  function go(href: string) {
    setOpen(false);
    onNavigate?.();
    router.push(href);
  }

  function submit(term = query) {
    const q = term.trim();
    if (!q) return;
    remember(q);
    go(`/search?q=${encodeURIComponent(q)}`);
  }

  function searchChip(term: string) {
    updateQuery(term);
    remember(term);
    input.current?.focus();
  }

  const localGames = useMemo<GameHit[]>(() => {
    const needle = query.trim();
    if (!needle) return [];
    return catalogue
      .filter((game) => gameMatchesQuery(game, needle))
      .slice(0, 4)
      .map((game) => {
        const art = realArt(game.slug);
        return { slug: game.slug, name: game.name, thumb: art.hero?.path ?? art.logo?.path ?? `/art/${game.slug}.jpg` };
      });
  }, [query]);
  const games = (results?.length ? results : localGames).slice(0, 4);
  const typed = query.trim().length > 0;
  const empty = typed && results !== null && games.length === 0;

  return (
    <div ref={box} className="relative w-full font-sans">
      <label className="relative block">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#8b98a5]" aria-hidden="true" />
        <input
          ref={input}
          value={query}
          autoFocus={autoFocus}
          onFocus={() => setOpen(true)}
          onChange={(event) => updateQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              submit();
            }
            if (event.key === "Escape") setOpen(false);
          }}
          placeholder="Search games…"
          aria-label="Search games…"
          className="h-10 w-full rounded-xl border border-white/10 bg-[rgba(255,255,255,0.045)] pr-3 pl-9 text-sm text-[#f8fafc] placeholder:text-[#8b98a5] focus:border-[#c4b5fd] focus:ring-2 focus:ring-[#c4b5fd] focus:outline-none"
        />
      </label>
      {open ? (
        <div className="absolute top-12 right-0 left-0 z-[60] max-h-[70vh] overflow-y-auto rounded-2xl border border-[rgba(255,255,255,0.14)] bg-[#111420] p-3 shadow-2xl">
          {typed ? (
            <>
              {empty ? <p className="px-3 py-4 text-sm text-[#c5ced6]">No matches for “{query.trim()}”.</p> : null}
              {games.length ? (
                <Group title="Games">
                  {games.map((game) => {
                    const categories = categoryPills.filter((item) => supportedCategories(game.slug).includes(item.id));
                    return (
                      <div key={game.slug} className="flex w-full flex-wrap items-center gap-2 rounded-xl px-2 py-2 hover:bg-white/5">
                        <button
                          type="button"
                          onClick={() => {
                            remember(query);
                            go(`/games/${game.slug}`);
                          }}
                          className="flex min-w-0 flex-1 items-center gap-3 text-left"
                        >
                          <span className="relative block size-10 shrink-0 overflow-hidden rounded-lg">
                            <Image src={game.thumb} alt="" fill sizes="40px" className="object-cover" />
                          </span>
                          <span className="font-semibold text-[#f8fafc] md:truncate">{game.name}</span>
                        </button>
                        {categories.length ? (
                          <div className="hidden flex-wrap items-center gap-1 sm:justify-end md:flex">
                            {categories.map((category) => (
                              <button
                                key={category.id}
                                type="button"
                                onClick={() => {
                                  remember(query);
                                  go(`/games/${game.slug}?tab=${category.id}`);
                                }}
                                className="rounded-full border border-white/15 bg-[#131624] px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#c5ced6] hover:border-[rgba(139,92,246,0.55)] hover:bg-[rgba(139,92,246,0.18)] hover:text-[#ddd6fe]"
                              >
                                {category.label}
                              </button>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </Group>
              ) : null}
              <Link
                href={`/search?q=${encodeURIComponent(query.trim())}`}
                onClick={() => {
                  remember(query);
                  setOpen(false);
                  onNavigate?.();
                }}
                className="mt-1 block rounded-xl px-3 py-2 text-sm font-bold text-[#c4b5fd] hover:bg-white/5"
              >
                See all results
              </Link>
            </>
          ) : (
            <div className="space-y-4 px-1 py-1">
              <section>
                <div className="mb-2 flex items-center gap-2">
                  <TrendingUp className="size-3.5 text-[#8b5cf6]" aria-hidden="true" />
                  <p className="text-sm font-semibold text-[#c5ced6]">Popular searches</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {popularSearches.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => searchChip(term)}
                      className="rounded-full bg-[linear-gradient(135deg,#4f46e5,#7c3aed)] px-3 py-1.5 text-sm font-semibold text-white hover:brightness-110"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </section>
              {recent.length ? (
                <section>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Clock className="size-3.5 text-[#8b5cf6]" aria-hidden="true" />
                      <p className="text-sm font-semibold text-[#c5ced6]">Recent searches</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => clearRecentSearches()}
                      className="text-sm font-semibold text-[#c4b5fd] hover:text-[#ddd6fe]"
                    >
                      Clear all
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {recent.map((term) => (
                      <span key={term} className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-[#1a1d2e] py-1 pr-1.5 pl-3 text-sm text-[#e2e8f0]">
                        <button type="button" onClick={() => searchChip(term)} className="font-medium">
                          {term}
                        </button>
                        <button
                          type="button"
                          aria-label={`Remove ${term}`}
                          onClick={() => removeRecentSearch(term)}
                          className="grid size-5 place-items-center rounded-full text-[#94a3b8] hover:bg-white/10 hover:text-white"
                        >
                          <X className="size-3" aria-hidden="true" />
                        </button>
                      </span>
                    ))}
                  </div>
                </section>
              ) : null}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-1">
      <p className="px-2 py-1 text-[11px] font-bold tracking-wide text-[#8b98a5] uppercase">{title}</p>
      {children}
    </div>
  );
}
