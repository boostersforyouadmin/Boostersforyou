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

Approved sellers list their own prices under `/currency`. Buyers see those listings, cheapest first. Payment is a labelled test mode in `src/lib/payments.ts`: the site records a hold and a release, and does not charge a card. Stripe Connect can replace those two functions later, using `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, and `STRIPE_WEBHOOK_SECRET`. Payout shares live in `PAYOUT` in `src/lib/marketplace-config.ts`. Sellers set their own price for boosting, coaching, accounts, and currency. The site fee on a completed order is `1 - PAYOUT.seller.keep` (8% while keep is 0.92), so the seller keeps 92%. After `topMinSales` completed sales and a `topMinPositive` rating (100 sales and 90%), the fee is `1 - PAYOUT.seller.topKeep` (4% while top keep is 0.96), so the seller keeps 96%. Tips are kept in full. Buyers do not see these shares. Withdrawals need 5 completed orders and an account that is 7 days old, then run on Mondays, with each order clearing 7 days after completion.

## Live chat (Crisp)

The site loads `https://client.crisp.chat/l.js` on every page once a website ID is set. Set `NEXT_PUBLIC_CRISP_WEBSITE_ID` (see `.env.example`), or paste the ID into `CRISP_WEBSITE_ID_PLACEHOLDER` in `src/lib/crisp.ts`. If both are empty, no chat is rendered.

The launcher uses Crisp’s `cyan` theme, the closest preset to the site teal `#22d3ee`, in dark mode, and sits bottom-right. On screens under 768px the closed button is lifted above the mobile bottom nav. The open mobile chat stays full screen. The session segment is `boosting`, `accounts`, `currency`, or `coaching` on those sections.

Do not put a person’s name on the chat. In Crisp, set the website name that appears in the chat header to **Boostersforyou Support**.

### What to set in the Crisp dashboard

1. Copy the website ID from **Settings → Workspace Settings → Setup & Integrations** (the `CRISP_WEBSITE_ID` in the chatbox snippet) into `NEXT_PUBLIC_CRISP_WEBSITE_ID` or `CRISP_WEBSITE_ID_PLACEHOLDER`.
2. **Settings → Chatbox → Appearance → Welcome message.** Set it to: `Hi. Send a message and the Boostersforyou team will reply here.`
3. Leave the chatbox on the right. Do not add a mobile bottom offset in **Settings → Chatbox → Customization → Position offsets**. The site already lifts the closed launcher. A custom color of `#22d3ee` under **Customization → Custom colors** is optional and only applies on plans that include it; the site still sets the `cyan` theme.
4. Leave **Hide the chatbox if all operators are away** off (**Settings → Chatbox Settings → Chatbox Behavior**), or the button disappears when nobody is online. Online and offline follow whether an operator is available in the Crisp app.
5. Install the Crisp phone app and sign in there to reply.

Quick replies are not set in code. Crisp only shows them from a dashboard trigger, and a trigger that also sends a message can hide them.

1. Open **AI Agent → Automate → Message Triggers**.
2. Click **New Trigger**. Name it `Site quick replies`. Identifier: `site-quick-replies`.
3. Add one action: **Change quick replies**. Do not add **Show a message** on this trigger.
4. Add these four replies, in this order: `Order status`, `Boosting question`, `Become a seller`, `Something else`.
5. Event: **On pages**, matching the site (`https://boostersforyou.com/**` and the same pattern for any preview host), or **After delay** of `0` seconds if the page matcher is awkward. Platforms: desktop and mobile.
6. Enable the trigger and save. Open the chat before a conversation has started; the chips show then, not after a thread is already open.

To ask for an email only while support is offline, use **AI Agent → Automate → Workflow Builder**: start when a user sends a message, branch on **Support is Available** = offline, and ask for an email on that branch. Leave it optional.

## Games

Valorant, League of Legends, Counter-Strike 2, Marvel Rivals, Dota 2, Apex Legends, Call of Duty, World of Warcraft, Destiny 2, and Overwatch 2. Each title has its own page under `/games`.

Game cards and game-page heroes use official art in `public/art/real/<slug>-hero.jpg` and `public/art/real/<slug>-logo.png`. Sources are listed in `data/art-sources.json`. A missing hero falls back to `public/art/<slug>.jpg`. Each service picture is a 640×480 JPEG at `public/art/<game>/<service>.jpg`, and a missing file still falls back to generated artwork.
