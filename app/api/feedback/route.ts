import { type NextRequest } from "next/server";
import { getCurrentUser, HttpError, jsonError } from "@/lib/auth/server";
import { getDb } from "@/lib/db/mongodb";
import { nowIso } from "@/lib/time";
import type { Feedback } from "@/types/models";

export const dynamic = "force-dynamic";

const allowedRatings = new Set(["helpful", "not_helpful", "unsafe", "other"]);

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);
    const body = (await request.json()) as Partial<Feedback>;
    if (!body.rating || !allowedRatings.has(body.rating)) {
      throw new HttpError(400, "A valid rating is required.");
    }

    const feedback: Omit<Feedback, "_id"> = {
      userId: user.uid,
      sessionId: body.sessionId,
      messageId: body.messageId,
      rating: body.rating,
      comment: body.comment?.slice(0, 1000),
      createdAt: nowIso()
    };

    const db = await getDb();
    const result = await db.collection("feedback").insertOne(feedback);
    return Response.json({ feedback: { ...feedback, _id: result.insertedId.toString() } });
  } catch (error) {
    return jsonError(error);
  }
}
