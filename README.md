# Boostersforyou

Marketing site for Boostersforyou, run by the Boostersforyou team. Prices are sample figures, shown in USD by default. Reviews are labelled example placeholders. The quote form never leaves the browser.

## Preview

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Production build

```bash
npm run build
npm start
```

Deploy the Next.js app on Vercel. Copy the names in `.env.example` into the Vercel project. Do not commit real values.

Seller applications, listings, and orders use Postgres when `DATABASE_URL` or `POSTGRES_URL` is set. The Vercel Neon integration fills `DATABASE_URL`. With neither URL set, local dev keeps using `data/marketplace-store.json`. That file does not persist on Vercel.

## Currency marketplace

Approved sellers list their own prices under `/currency`. Buyers see those listings, cheapest first. Payment is a labelled test mode in `src/lib/payments.ts`: the site records a hold and a release, and does not charge a card. Stripe Connect can replace those two functions later, using `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, and `STRIPE_WEBHOOK_SECRET`. The site fee is 5%, or 3% for a seller with 100+ completed sales and a 98%+ positive rating (`SELLER_COMMISSION` in `src/lib/marketplace-config.ts`). Buyers do not see the fee.

## Games

Valorant, League of Legends, Counter-Strike 2, Marvel Rivals, Dota 2, Apex Legends, Call of Duty, World of Warcraft, Destiny 2, and Overwatch 2. Each title has its own page under `/games`.

Game cards and game-page heroes use official art in `public/art/real/<slug>-hero.jpg` and `public/art/real/<slug>-logo.png`. Sources are listed in `data/art-sources.json`. A missing hero falls back to `public/art/<slug>.jpg`. Each service picture is a 640×480 JPEG at `public/art/<game>/<service>.jpg`, and a missing file still falls back to generated artwork.
