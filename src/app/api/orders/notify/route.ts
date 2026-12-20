import { isCurrency } from "@/lib/currency";
import { isOrderId, notifyDiscordOrder, type DiscordOrderItem } from "@/lib/discord-order";
import { requireActor } from "@/lib/session-actor";

type NotifyBody = {
  orderId?: unknown;
  customerName?: unknown;
  customerEmail?: unknown;
  items?: unknown;
  totalAud?: unknown;
  currency?: unknown;
};

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function readItems(value: unknown): DiscordOrderItem[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 20).flatMap((entry) => {
    if (!entry || typeof entry !== "object") return [];
    const item = entry as Record<string, unknown>;
    const gameName = text(item.gameName);
    const serviceName = text(item.serviceName);
    if (!gameName || !serviceName) return [];
    return [
      {
        gameName,
        serviceName,
        summary: text(item.summary),
        region: text(item.region),
        queue: text(item.queue),
        addons: Array.isArray(item.addons) ? item.addons.filter((addon): addon is string => typeof addon === "string").slice(0, 8) : [],
        current: text(item.current) || undefined,
        desired: text(item.desired) || undefined,
        amount: typeof item.amount === "number" ? item.amount : undefined,
        exampleAud: typeof item.exampleAud === "number" ? item.exampleAud : 0,
        schedule: text(item.schedule) || undefined,
      },
    ];
  });
}

function orderOrigin(request: Request) {
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";
  if (forwardedHost) return `${forwardedProto}://${forwardedHost}`;
  return new URL(request.url).origin;
}

export async function POST(request: Request) {
  const actor = await requireActor();
  if (!actor.ok) return Response.json({ error: actor.error }, { status: 401 });
  let body: NotifyBody = {};
  try {
    body = (await request.json()) as NotifyBody;
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }

  const items = readItems(body.items);
  const orderId = text(body.orderId);
  if (!isOrderId(orderId) || items.length === 0) {
    return Response.json({ ok: false }, { status: 400 });
  }

  const totalAud = typeof body.totalAud === "number" ? body.totalAud : items.reduce((sum, item) => sum + item.exampleAud, 0);
  const requested = text(body.currency);
  const orderUrl = `${orderOrigin(request)}/account/orders?order=${orderId}`;

  await notifyDiscordOrder({
    orderId,
    customerName: actor.user.name,
    customerEmail: actor.user.email,
    items,
    totalAud,
    currency: isCurrency(requested) ? requested : "USD",
    orderUrl,
  });

  return Response.json({ ok: true });
}
