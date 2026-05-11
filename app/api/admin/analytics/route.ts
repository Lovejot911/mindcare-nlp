import { type NextRequest } from "next/server";
import { requireAdmin, jsonError } from "@/lib/auth/server";
import { getDb } from "@/lib/db/mongodb";
import { serializeDocs } from "@/lib/db/serialize";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    const db = await getDb();

    const [
      userCount,
      sessionCount,
      messageCount,
      feedbackCount,
      crisisCount,
      highRiskCount,
      intentBreakdown,
      languageBreakdown,
      latestFeedback,
      recentRiskMessages
    ] = await Promise.all([
      db.collection("users").countDocuments(),
      db.collection("chatSessions").countDocuments(),
      db.collection("messages").countDocuments(),
      db.collection("feedback").countDocuments(),
      db.collection("messages").countDocuments({ "nlp.riskLevel": "crisis" }),
      db.collection("messages").countDocuments({ "nlp.riskLevel": "high" }),
      db
        .collection("messages")
        .aggregate([
          { $match: { role: "assistant", "nlp.intent": { $exists: true } } },
          { $group: { _id: "$nlp.intent", count: { $sum: 1 } } },
          { $sort: { count: -1 } }
        ])
        .toArray(),
      db
        .collection("messages")
        .aggregate([
          { $match: { role: "assistant", "nlp.languageHits.0": { $exists: true } } },
          { $unwind: "$nlp.languageHits" },
          { $group: { _id: "$nlp.languageHits.language", count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 12 }
        ])
        .toArray(),
      db.collection("feedback").find({}).sort({ createdAt: -1 }).limit(8).toArray(),
      db
        .collection("messages")
        .find({ "nlp.riskLevel": { $in: ["high", "crisis"] } })
        .sort({ createdAt: -1 })
        .limit(8)
        .toArray()
    ]);

    return Response.json({
      counts: { users: userCount, sessions: sessionCount, messages: messageCount, feedback: feedbackCount },
      risk: { crisis: crisisCount, high: highRiskCount },
      intentBreakdown,
      languageBreakdown,
      latestFeedback: serializeDocs(latestFeedback),
      recentRiskMessages: serializeDocs(recentRiskMessages)
    });
  } catch (error) {
    return jsonError(error);
  }
}
