import { convertFromAud, formatMoney, isCurrency, type CurrencyCode } from "@/lib/currency";

export type DiscordOrderItem = {
  gameName: string;
  serviceName: string;
  summary: string;
  region: string;
  queue: string;
  addons: string[];
  current?: string;
  desired?: string;
  amount?: number;
  exampleAud: number;
  schedule?: string;
};

export type DiscordOrderPayload = {
  orderId: string;
  customerName?: string;
  customerEmail?: string;
  items: DiscordOrderItem[];
  totalAud: number;
  currency?: CurrencyCode;
  orderUrl?: string;
};

const orderIdPattern = /^BFY-[A-Z0-9]{6}$/;

export function isOrderId(value: string) {
  return orderIdPattern.test(value);
}

function clip(value: string, max: number) {
  const clean = value.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1)}…`;
}

function money(amountAud: number, currency: CurrencyCode) {
  return formatMoney(convertFromAud(amountAud, currency), currency);
}

function itemDetails(item: DiscordOrderItem, currency: CurrencyCode) {
  const lines = [item.summary];
  if (item.current || item.desired) lines.push(`${item.current ?? "Start"} → ${item.desired ?? "Goal"}`);
  if (item.region) lines.push(`Region: ${item.region}`);
  if (item.queue) lines.push(`Queue: ${item.queue}`);
  if (item.amount) lines.push(`Amount: ${item.amount}`);
  if (item.addons.length > 0) lines.push(`Options: ${item.addons.join(", ")}`);
  if (item.schedule) lines.push(`Schedule: ${item.schedule}`);
  lines.push(money(item.exampleAud, currency));
  return clip(lines.filter(Boolean).join("\n"), 1000);
}

export function buildDiscordOrderBody(order: DiscordOrderPayload) {
  const games = [...new Set(order.items.map((item) => item.gameName))].join(", ") || "Not specified";
  const customer =
    order.customerName || order.customerEmail
      ? [order.customerName, order.customerEmail].filter(Boolean).join("\n")
      : "Demo account";
  const currency = order.currency && isCurrency(order.currency) ? order.currency : "USD";
  const chosen = money(order.totalAud, currency);
  const usd = money(order.totalAud, "USD");
  const itemFields = order.items.slice(0, 20).map((item, index) => ({
    name: clip(`${index + 1}. ${item.gameName} · ${item.serviceName}`, 256),
    value: itemDetails(item, currency),
  }));

  return {
    embeds: [
      {
        title: clip(`New order #${order.orderId}`, 256),
        url: order.orderUrl,
        color: 0x22d3ee,
        timestamp: new Date().toISOString(),
        fields: [
          { name: "Games", value: clip(games, 1024) },
          ...itemFields,
          { name: "Quantity", value: String(order.items.length), inline: true },
          { name: "Total", value: `${chosen} (USD ${usd})`, inline: true },
          { name: "Customer", value: clip(customer, 1024) },
          ...(order.orderUrl ? [{ name: "Order", value: order.orderUrl }] : []),
        ],
      },
    ],
  };
}

function safeError(error: unknown) {
  const message = error instanceof Error ? error.message : "unknown error";
  return message.replace(/https?:\/\/\S+/g, "[redacted]");
}

async function postDiscord(body: unknown, label: string) {
  const webhookUrl = process.env.DISCORD_ORDERS_WEBHOOK_URL;
  if (!webhookUrl) {
    console.info("DISCORD_ORDERS_WEBHOOK_URL is not set; order notification skipped.");
    return;
  }
  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    console.info(`Discord ${label} webhook status ${response.status}`);
  } catch (error) {
    console.error(`Discord ${label} webhook failed: ${safeError(error)}`);
  }
}

/** Posts the order embed. Missing config and webhook failures are logged and swallowed. */
export async function notifyDiscordOrder(order: DiscordOrderPayload) {
  await postDiscord(buildDiscordOrderBody(order), "order");
}

export async function notifyDiscordStaffApplication(input: { email: string; discord: string; roles: string[]; games: string[]; country: string }) {
  await postDiscord(
    {
      embeds: [
        {
          title: "New staff application",
          color: 0x22d3ee,
          fields: [
            { name: "Roles", value: clip(input.roles.join(", ") || "None", 256) },
            { name: "Discord", value: clip(input.discord, 256) },
            { name: "Email", value: clip(input.email, 256) },
            { name: "Country", value: clip(input.country, 256), inline: true },
            { name: "Games", value: clip(input.games.join(", "), 1024) },
          ],
        },
      ],
    },
    "staff application",
  );
}

export async function notifyDiscordSellerApplication(input: { name: string; discord: string; games: string }) {
  await postDiscord(
    {
      embeds: [
        {
          title: "New seller application",
          color: 0x22d3ee,
          fields: [
            { name: "Name", value: clip(input.name, 256) },
            { name: "Discord", value: clip(input.discord, 256) },
            { name: "Games and servers", value: clip(input.games, 1024) },
          ],
        },
      ],
    },
    "seller application",
  );
}

export async function notifyDiscordCurrencyOrder(input: { orderId: string; gameName: string; summary: string; totalUsd: number }) {
  await postDiscord(
    {
      embeds: [
        {
          title: `Currency order ${input.orderId}`,
          color: 0x22d3ee,
          fields: [
            { name: "Game", value: clip(input.gameName, 256) },
            { name: "Order", value: clip(input.summary, 1024) },
            { name: "Buyer total", value: `USD ${input.totalUsd.toFixed(2)}` },
          ],
        },
      ],
    },
    "currency order",
  );
}
