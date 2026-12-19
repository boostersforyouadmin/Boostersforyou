import Link from "next/link";

import { BrandLogo } from "@/components/brand-logo";
import { DiscordInvite } from "@/components/discord-invite";
import { TrustpilotWidget } from "@/components/trustpilot-widget";
import { games } from "@/lib/catalog";

export function SiteFooter() {
  return (
    <footer className="border-t border-white/10 bg-[#0f1115] pb-24 md:pb-0">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-14 sm:grid-cols-2 lg:grid-cols-3">
        <div className="sm:col-span-2 lg:col-span-1">
          <BrandLogo variant="lockup" alt="Boostersforyou" className="h-8 w-auto" />
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            A boosting desk run by the Boostersforyou team. Rank climbs,
            placements, win boosts, and coaching. Quotes in your currency.
          </p>
          <DiscordInvite className="mt-5" />
          <div className="mt-5">
            <TrustpilotWidget />
          </div>
        </div>
        <div>
          <p className="font-mono text-[0.68rem] tracking-[0.16em] text-primary uppercase">
            Desk
          </p>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>
              <Link href="/become-a-seller" className="hover:text-foreground">
                Become a Seller
              </Link>
            </li>
            <li>
              <Link href="/how-it-works" className="hover:text-foreground">
                How it works
              </Link>
            </li>
            <li>
              <Link href="/pricing" className="hover:text-foreground">
                Pricing
              </Link>
            </li>
            <li>
              <Link href="/faq" className="hover:text-foreground">
                FAQ
              </Link>
            </li>
            <li>
              <Link href="/reviews" className="hover:text-foreground">
                Reviews
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-foreground">
                Contact
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="font-mono text-[0.68rem] tracking-[0.16em] text-primary uppercase">
            Legal
          </p>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>
              <Link href="/terms" className="hover:text-foreground">
                Terms of Service
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="hover:text-foreground">
                Privacy Policy
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <details className="mx-auto w-full max-w-6xl border-t border-white/10 px-5 py-6 md:hidden">
        <summary className="cursor-pointer font-mono text-[0.68rem] tracking-[0.16em] text-primary uppercase">Games</summary>
        <ul className="mt-3 grid grid-cols-2 gap-2">
          {[...games].sort((a, b) => a.name.localeCompare(b.name, "en")).map((game) => (
            <li key={game.slug}>
              <Link href={`/games/${game.slug}`} className="text-sm text-muted-foreground hover:text-foreground">
                {game.name}
              </Link>
            </li>
          ))}
        </ul>
      </details>
      <div className="mx-auto hidden w-full max-w-6xl border-t border-white/10 px-5 py-10 md:block">
        <p className="font-mono text-[0.68rem] tracking-[0.16em] text-primary uppercase">
          Games
        </p>
        <ul className="mt-3 columns-3 gap-6 lg:columns-4">
          {[...games].sort((a, b) => a.name.localeCompare(b.name, "en")).map((game) => (
            <li key={game.slug} className="break-inside-avoid py-1">
              <Link
                href={`/games/${game.slug}`}
                className="text-sm text-muted-foreground hover:text-foreground"
              >
                {game.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-5 pt-6 pb-6 text-xs leading-5 text-muted-foreground sm:flex-row sm:items-start sm:justify-between">
          <p>© 2026 Boostersforyou.</p>
          <p className="max-w-xl sm:text-right">
            Game names are trademarks of their owners. Boostersforyou is not
            affiliated with or endorsed by those publishers. Boosting can
            breach a game’s terms.
          </p>
        </div>
      </div>
    </footer>
  );
}
