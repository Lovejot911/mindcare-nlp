import { type NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { requireAdmin, HttpError, jsonError } from "@/lib/auth/server";
import { getDb } from "@/lib/db/mongodb";
import { serializeDocs } from "@/lib/db/serialize";
import { nowIso } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    const db = await getDb();
    const status = request.nextUrl.searchParams.get("status");
    const filter: Record<string, unknown> = {
      role: "assistant",
      "nlp.riskLevel": { $in: ["high", "crisis"] }
    };
    if (status === "new" || status === "reviewed") filter.riskReviewStatus = status;

    const messages = await db.collection("messages").find(filter).sort({ createdAt: -1 }).limit(100).toArray();
    return Response.json({ riskFlags: serializeDocs(messages) });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireAdmin(request);
    const body = (await request.json()) as { messageId?: string; adminNote?: string };
    if (!body.messageId || !ObjectId.isValid(body.messageId)) throw new HttpError(400, "Valid messageId is required.");

    const db = await getDb();
    await db.collection("messages").updateOne(
      { _id: new ObjectId(body.messageId) },
      {
        $set: {
          riskReviewStatus: "reviewed",
          reviewedAt: nowIso(),
          reviewedBy: admin.uid,
          adminNote: body.adminNote?.slice(0, 1000) || ""
        }
      }
    );
    await db.collection("adminAuditLogs").insertOne({
      adminUserId: admin.uid,
      action: "review_risk_message",
      targetId: body.messageId,
      createdAt: nowIso()
    });

    return Response.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
