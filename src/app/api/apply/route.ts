import { connection } from "next/server";

import { notifyDiscordStaffApplication } from "@/lib/discord-order";
import { isAdminEmail } from "@/lib/marketplace-store";
import { listStaffApplications, reviewStaffApplication, submitStaffApplication, type StaffApplicationInput } from "@/lib/staff-applications";

function emailOf(request: Request) {
  return (request.headers.get("x-bfy-email") || "").trim().toLowerCase();
}

function clientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip") || "unknown";
}

export async function GET(request: Request) {
  await connection();
  const view = new URL(request.url).searchParams.get("view");
  if (view !== "admin") return Response.json({ error: "Not found." }, { status: 404 });
  const email = emailOf(request);
  if (!isAdminEmail(email)) return Response.json({ error: "Admin only." }, { status: 403 });
  return Response.json({ applications: await listStaffApplications() });
}

export async function POST(request: Request) {
  await connection();
  const body = (await request.json().catch(() => ({}))) as Partial<StaffApplicationInput> & { action?: string; id?: string; status?: string };
  const email = emailOf(request);
  if (body.action === "review") {
    const status = body.status === "approved" || body.status === "rejected" ? body.status : null;
    if (!status || !body.id) return Response.json({ error: "Choose approve or reject." }, { status: 400 });
    const result = await reviewStaffApplication(body.id, status, email);
    if (!result.ok) return Response.json({ error: result.error }, { status: result.error === "Admin only." ? 403 : 400 });
    return Response.json({ application: result.application });
  }
  const result = await submitStaffApplication({
    email: typeof body.email === "string" ? body.email : "",
    discord: typeof body.discord === "string" ? body.discord : "",
    country: typeof body.country === "string" ? body.country : "",
    ageConfirmed: body.ageConfirmed === true,
    roles: Array.isArray(body.roles) ? body.roles.filter((role): role is string => typeof role === "string") : [],
    games: Array.isArray(body.games) ? body.games.filter((game): game is string => typeof game === "string") : [],
    rankProof: typeof body.rankProof === "string" ? body.rankProof : "",
    screenshotUrl: typeof body.screenshotUrl === "string" ? body.screenshotUrl : "",
    region: typeof body.region === "string" ? body.region : "",
    availability: typeof body.availability === "string" ? body.availability : "",
    otherSites: typeof body.otherSites === "string" ? body.otherSites : "",
    why: typeof body.why === "string" ? body.why : "",
    agreed: body.agreed === true,
    signedName: typeof body.signedName === "string" ? body.signedName : "",
    signedIp: clientIp(request),
  });
  if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
  await notifyDiscordStaffApplication({
    email: result.application.email,
    discord: result.application.discord,
    roles: result.application.roles,
    games: result.application.games,
    country: result.application.country,
  });
  return Response.json({ application: { id: result.application.id, status: result.application.status } });
}
