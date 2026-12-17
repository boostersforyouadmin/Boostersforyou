import { cookies } from "next/headers";
import { connection } from "next/server";

import { sessionCookieName, userFromToken } from "@/lib/account-auth";
import { listEnquiries, notifyEnquiry, saveEnquiry, setEnquiryStatus, validateEnquiry, type Enquiry } from "@/lib/enquiries";
import { isAdminEmail } from "@/lib/marketplace-store";

async function adminUser() {
  const jar = await cookies();
  const user = await userFromToken(jar.get(sessionCookieName())?.value);
  if (!user || !isAdminEmail(user.email)) return null;
  return user;
}

export async function GET() {
  await connection();
  if (!(await adminUser())) return Response.json({ error: "Admin only." }, { status: 403 });
  return Response.json({ enquiries: await listEnquiries() });
}

export async function POST(request: Request) {
  await connection();
  const body = (await request.json().catch(() => ({}))) as Partial<Enquiry>;
  const checked = validateEnquiry(body);
  if (!checked.ok) return Response.json({ error: checked.error }, { status: 400 });
  const enquiry = await saveEnquiry(checked.enquiry);
  await notifyEnquiry(enquiry);
  return Response.json({ ok: true, id: enquiry.id });
}

export async function PATCH(request: Request) {
  await connection();
  if (!(await adminUser())) return Response.json({ error: "Admin only." }, { status: 403 });
  const body = (await request.json().catch(() => ({}))) as { id?: string; status?: string };
  if (!body.id || (body.status !== "new" && body.status !== "read" && body.status !== "closed")) {
    return Response.json({ error: "Choose a status." }, { status: 400 });
  }
  await setEnquiryStatus(body.id, body.status);
  return Response.json({ ok: true });
}
