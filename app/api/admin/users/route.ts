import { type NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { requireAdmin, HttpError, jsonError } from "@/lib/auth/server";
import { getDb } from "@/lib/db/mongodb";
import { serializeDocs } from "@/lib/db/serialize";
import { nowIso } from "@/lib/time";
import type { UserRole, UserStatus } from "@/types/models";

export const dynamic = "force-dynamic";

const roles = new Set<UserRole>(["user", "admin"]);
const statuses = new Set<UserStatus>(["active", "blocked"]);

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    const db = await getDb();
    const users = await db.collection("users").find({}).sort({ lastLoginAt: -1 }).limit(200).toArray();
    return Response.json({ users: serializeDocs(users) });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireAdmin(request);
    const body = (await request.json()) as { userId?: string; role?: UserRole; status?: UserStatus };
    if (!body.userId || !ObjectId.isValid(body.userId)) throw new HttpError(400, "Valid userId is required.");
    if (body.role && !roles.has(body.role)) throw new HttpError(400, "Invalid role.");
    if (body.status && !statuses.has(body.status)) throw new HttpError(400, "Invalid status.");

    const update: Record<string, unknown> = { updatedAt: nowIso() };
    if (body.role) update.role = body.role;
    if (body.status) update.status = body.status;

    const db = await getDb();
    await db.collection("users").updateOne({ _id: new ObjectId(body.userId) }, { $set: update });
    await db.collection("adminAuditLogs").insertOne({
      adminUserId: admin.uid,
      action: "update_user",
      targetId: body.userId,
      metadata: update,
      createdAt: nowIso()
    });

    return Response.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
