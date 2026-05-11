import { type NextRequest } from "next/server";
import { findOrCreateUser, jsonError, verifyRequestAuth } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as { inviteCode?: string };
    const claims = await verifyRequestAuth(request);
    const user = await findOrCreateUser(claims, body.inviteCode);
    return Response.json({ user });
  } catch (error) {
    return jsonError(error);
  }
}
