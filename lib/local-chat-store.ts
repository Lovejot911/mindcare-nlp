"use client";

import { analyzeMessage, compareRisk } from "@/lib/nlp/engine";
import type { ChatMessage, ChatSession, Feedback, NlpResult } from "@/types/models";

const SESSION_KEY = "mindcare_local_sessions";
const FEEDBACK_KEY = "mindcare_local_feedback";

export type LocalStoredSession = ChatSession & {
  messages: ChatMessage[];
};

function createId(prefix: string) {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

function makeTitle(message: string) {
  const cleaned = message.trim().replace(/\s+/g, " ");
  return cleaned.length > 46 ? `${cleaned.slice(0, 43)}...` : cleaned || "New chat";
}

export function loadStoredSessions() {
  return readJson<LocalStoredSession[]>(SESSION_KEY, []).sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
}

export function saveStoredSessions(sessions: LocalStoredSession[]) {
  writeJson(SESSION_KEY, sessions);
}

export function getStoredSession(sessionId: string) {
  return loadStoredSessions().find((session) => session._id === sessionId) || null;
}

export function sendLocalMessage(sessionId: string | undefined, content: string) {
  const sessions = loadStoredSessions();
  const now = new Date().toISOString();
  const nlp = analyzeMessage(content);
  const existing = sessionId ? sessions.find((item) => item._id === sessionId) : null;
  const nextSessionId = existing?._id || createId("session");

  const userMessage: ChatMessage = {
    _id: createId("message"),
    sessionId: nextSessionId,
    userId: "local-demo-user",
    role: "user",
    content,
    createdAt: now
  };

  const assistantMessage: ChatMessage = {
    _id: createId("message"),
    sessionId: nextSessionId,
    userId: "local-demo-user",
    role: "assistant",
    content: nlp.response,
    createdAt: new Date().toISOString(),
    nlp,
    riskReviewStatus: nlp.riskLevel === "high" || nlp.riskLevel === "crisis" ? "new" : undefined
  };

  const nextSession: LocalStoredSession = existing
    ? {
        ...existing,
        updatedAt: assistantMessage.createdAt,
        lastMessagePreview: content.slice(0, 120),
        messageCount: existing.messageCount + 2,
        riskLevel: compareRisk(existing.riskLevel, nlp.riskLevel),
        messages: [...existing.messages, userMessage, assistantMessage]
      }
    : {
        _id: nextSessionId,
        userId: "local-demo-user",
        title: makeTitle(content),
        createdAt: now,
        updatedAt: assistantMessage.createdAt,
        lastMessagePreview: content.slice(0, 120),
        messageCount: 2,
        riskLevel: nlp.riskLevel,
        messages: [userMessage, assistantMessage]
      };

  const nextSessions = [nextSession, ...sessions.filter((item) => item._id !== nextSessionId)];
  saveStoredSessions(nextSessions);

  return {
    session: nextSession,
    userMessage,
    assistantMessage,
    nlp
  };
}

export function saveLocalFeedback(feedback: Pick<Feedback, "sessionId" | "messageId" | "rating">) {
  const current = readJson<Feedback[]>(FEEDBACK_KEY, []);
  const item: Feedback = {
    _id: createId("feedback"),
    userId: "local-demo-user",
    sessionId: feedback.sessionId,
    messageId: feedback.messageId,
    rating: feedback.rating,
    createdAt: new Date().toISOString()
  };
  writeJson(FEEDBACK_KEY, [item, ...current].slice(0, 50));
}

export function loadLocalFeedback() {
  return readJson<Feedback[]>(FEEDBACK_KEY, []);
}

export function markLocalRiskReviewed(messageId: string, note: string) {
  const sessions = loadStoredSessions();
  const nextSessions = sessions.map((session) => ({
    ...session,
    messages: session.messages.map((message) =>
      message._id === messageId
        ? {
            ...message,
            riskReviewStatus: "reviewed" as const,
            reviewedAt: new Date().toISOString(),
            reviewedBy: "local-demo-admin",
            adminNote: note
          }
        : message
    )
  }));
  saveStoredSessions(nextSessions);
}

export function countBy<T extends string>(items: T[]) {
  return items.reduce<Record<T, number>>(
    (acc, item) => {
      acc[item] = (acc[item] || 0) + 1;
      return acc;
    },
    {} as Record<T, number>
  );
}

export function messageNlp(message: ChatMessage): NlpResult | undefined {
  return message.role === "assistant" ? message.nlp : undefined;
}
