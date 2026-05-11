import { type NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { requireAdmin, HttpError, jsonError } from "@/lib/auth/server";
import { getDb } from "@/lib/db/mongodb";
import { serializeDoc, serializeDocs } from "@/lib/db/serialize";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    const db = await getDb();
    const sessionId = request.nextUrl.searchParams.get("sessionId");

    if (sessionId) {
      if (!ObjectId.isValid(sessionId)) throw new HttpError(400, "Invalid session id.");
      const session = await db.collection("chatSessions").findOne({ _id: new ObjectId(sessionId) });
      if (!session) throw new HttpError(404, "Session was not found.");
      const messages = await db.collection("messages").find({ sessionId }).sort({ createdAt: 1 }).toArray();
      const user = await db.collection("users").findOne({ uid: session.userId });
      return Response.json({
        session: serializeDoc(session),
        user: user ? serializeDoc(user) : null,
        messages: serializeDocs(messages)
      });
    }

    const sessions = await db.collection("chatSessions").find({}).sort({ updatedAt: -1 }).limit(100).toArray();
    const userIds = [...new Set(sessions.map((session) => String(session.userId)))];
    const users = await db.collection("users").find({ uid: { $in: userIds } }).toArray();
    const userMap = new Map(users.map((user) => [String(user.uid), user]));

    return Response.json({
      conversations: sessions.map((session) =>
        serializeDoc({
          ...session,
          user: userMap.get(String(session.userId)) || null
        })
      )
    });
  } catch (error) {
    return jsonError(error);
  }
}
