import Image from "next/image";
import Link from "next/link";

import { Price } from "@/components/price";
import { accountGames } from "@/lib/accounts";

export function AccountGameGrid({ query = "" }: { query?: string }) {
  const needle = query.trim().toLowerCase();
  const games = accountGames().filter((game) => needle.length === 0 || game.name.toLowerCase().includes(needle));
  return (
    <section className="mx-auto w-full max-w-7xl px-4 pb-16">
      <p className="text-xs font-semibold tracking-[0.16em] text-[#22d3ee] uppercase">Example listings</p>
      {games.length === 0 ? <p className="mt-4 text-sm text-muted-foreground">No games match that search.</p> : null}
      <ul className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {games.map((game) => (
          <li key={game.slug} className="min-w-0">
            <Link href={`/accounts/${game.slug}`} className="block overflow-hidden rounded-2xl border border-white/10 bg-[#171a21]">
              <span className="relative block aspect-[16/9]">
                <Image src={game.art} alt="" fill sizes="(max-width: 1024px) 50vw, 25vw" className="object-cover" />
              </span>
              <span className="block px-3 py-3">
                <span className="block truncate font-bold text-white">{game.name}</span>
                <span className="mt-1 block text-sm text-[#c5ced6]">{game.count} accounts</span>
                <span className="block text-sm text-[#c5ced6]">from <Price aud={game.fromAud} /></span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
