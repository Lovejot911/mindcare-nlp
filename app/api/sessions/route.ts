import { type NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { getCurrentUser, HttpError, jsonError } from "@/lib/auth/server";
import { getDb } from "@/lib/db/mongodb";
import { serializeDoc, serializeDocs } from "@/lib/db/serialize";
import type { ChatMessage, ChatSession } from "@/types/models";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);
    const db = await getDb();
    const sessionId = request.nextUrl.searchParams.get("sessionId");

    if (sessionId) {
      if (!ObjectId.isValid(sessionId)) throw new HttpError(400, "Invalid session id.");
      const session = await db.collection<ChatSession>("chatSessions").findOne({
        _id: new ObjectId(sessionId),
        userId: user.uid
      } as object);
      if (!session) throw new HttpError(404, "Session was not found.");
      const messages = await db
        .collection<ChatMessage>("messages")
        .find({ sessionId, userId: user.uid })
        .sort({ createdAt: 1 })
        .toArray();
      return Response.json({ session: serializeDoc(session), messages: serializeDocs(messages) });
    }

    const sessions = await db
      .collection<ChatSession>("chatSessions")
      .find({ userId: user.uid })
      .sort({ updatedAt: -1 })
      .limit(50)
      .toArray();

    return Response.json({ sessions: serializeDocs(sessions) });
  } catch (error) {
    return jsonError(error);
  }
}
