import { type NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { getCurrentUser, HttpError, jsonError } from "@/lib/auth/server";
import { getDb } from "@/lib/db/mongodb";
import { serializeDoc } from "@/lib/db/serialize";
import { analyzeMessage, compareRisk } from "@/lib/nlp/engine";
import { nowIso } from "@/lib/time";
import type { ChatMessage, ChatSession, RiskLevel } from "@/types/models";

export const dynamic = "force-dynamic";

function makeTitle(message: string) {
  const cleaned = message.trim().replace(/\s+/g, " ");
  return cleaned.length > 46 ? `${cleaned.slice(0, 43)}...` : cleaned || "New chat";
}

function assertSessionId(sessionId: string) {
  if (!ObjectId.isValid(sessionId)) throw new HttpError(400, "Invalid session id.");
  return new ObjectId(sessionId);
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);
    const body = (await request.json()) as { message?: string; sessionId?: string };
    const message = body.message?.trim();
    if (!message) throw new HttpError(400, "Message is required.");
    if (message.length > 2000) throw new HttpError(400, "Message is too long.");

    const db = await getDb();
    const now = nowIso();
    let session: ChatSession | null = null;

    if (body.sessionId) {
      session = (await db.collection<ChatSession>("chatSessions").findOne({
        _id: assertSessionId(body.sessionId),
        userId: user.uid
      } as object)) as ChatSession | null;
      if (!session) throw new HttpError(404, "Chat session was not found.");
    } else {
      const newSession: Omit<ChatSession, "_id"> = {
        userId: user.uid,
        title: makeTitle(message),
        createdAt: now,
        updatedAt: now,
        lastMessagePreview: message.slice(0, 120),
        messageCount: 0,
        riskLevel: "low"
      };
      const result = await db.collection("chatSessions").insertOne(newSession);
      session = { ...newSession, _id: result.insertedId.toString() };
    }

    const sessionId = String(session._id);
    const userMessage: Omit<ChatMessage, "_id"> = {
      sessionId,
      userId: user.uid,
      role: "user",
      content: message,
      createdAt: now
    };
    const userMessageResult = await db.collection("messages").insertOne(userMessage);

    const nlp = analyzeMessage(message);
    const assistantMessage: Omit<ChatMessage, "_id"> = {
      sessionId,
      userId: user.uid,
      role: "assistant",
      content: nlp.response,
      createdAt: nowIso(),
      nlp,
      riskReviewStatus: nlp.riskLevel === "high" || nlp.riskLevel === "crisis" ? "new" : undefined
    };
    const assistantMessageResult = await db.collection("messages").insertOne(assistantMessage);
    const nextRisk = compareRisk(session.riskLevel as RiskLevel, nlp.riskLevel);

    await db.collection("chatSessions").updateOne(
      { _id: assertSessionId(sessionId), userId: user.uid } as object,
      {
        $set: {
          updatedAt: nowIso(),
          lastMessagePreview: message.slice(0, 120),
          riskLevel: nextRisk
        },
        $inc: { messageCount: 2 }
      }
    );

    return Response.json({
      session: { ...serializeDoc(session), riskLevel: nextRisk, messageCount: session.messageCount + 2 },
      userMessage: serializeDoc({ ...userMessage, _id: userMessageResult.insertedId }),
      assistantMessage: serializeDoc({ ...assistantMessage, _id: assistantMessageResult.insertedId }),
      nlp
    });
  } catch (error) {
    return jsonError(error);
  }
}
