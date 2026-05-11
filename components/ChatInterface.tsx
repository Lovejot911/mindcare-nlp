"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, Bot, HeartHandshake, Send, Stethoscope, UserRound } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { apiFetch } from "@/lib/client-api";
import type { ChatMessage, ChatSession, NlpResult } from "@/types/models";

type ChatResponse = {
  session: ChatSession;
  userMessage: ChatMessage;
  assistantMessage: ChatMessage;
  nlp: NlpResult;
};

type SessionResponse = {
  session: ChatSession;
  messages: ChatMessage[];
};

const starterPrompts = [
  "I feel anxious before exams",
  "Mujhe panic jaisa lag raha hai",
  "I cannot sleep because of stress",
  "Which doctor should I talk to?"
];

export function ChatInterface() {
  const searchParams = useSearchParams();
  const initialSessionId = searchParams.get("sessionId");
  const { getToken } = useAuth();
  const [session, setSession] = useState<ChatSession | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const latestNlp = useMemo(
    () =>
      [...messages]
        .reverse()
        .find((message) => message.role === "assistant" && message.nlp)?.nlp,
    [messages]
  );

  useEffect(() => {
    if (!initialSessionId) return;
    apiFetch<SessionResponse>(`/api/sessions?sessionId=${initialSessionId}`, getToken)
      .then((payload) => {
        setSession(payload.session);
        setMessages(payload.messages);
      })
      .catch((err: Error) => setError(err.message));
  }, [getToken, initialSessionId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    const message = input.trim();
    if (!message || sending) return;

    setSending(true);
    setError(null);
    setInput("");

    try {
      const payload = await apiFetch<ChatResponse>("/api/chat", getToken, {
        method: "POST",
        body: JSON.stringify({ message, sessionId: session?._id })
      });
      setSession(payload.session);
      setMessages((current) => [...current, payload.userMessage, payload.assistantMessage]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send message.");
      setInput(message);
    } finally {
      setSending(false);
    }
  }

  async function sendFeedback(message: ChatMessage, rating: "helpful" | "not_helpful" | "unsafe") {
    try {
      await apiFetch("/api/feedback", getToken, {
        method: "POST",
        body: JSON.stringify({ messageId: message._id, sessionId: session?._id, rating })
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send feedback.");
    }
  }

  return (
    <section className="chat-shell">
      <header className="chat-header">
        <div>
          <span className="eyebrow">Chat</span>
          <h1>{session?.title || "Start a support chat"}</h1>
        </div>
        {latestNlp ? (
          <div className={`risk-pill ${latestNlp.riskLevel}`}>
            <AlertTriangle size={16} aria-hidden />
            <span>{latestNlp.riskLevel}</span>
          </div>
        ) : null}
      </header>

      {latestNlp?.riskLevel === "crisis" ? (
        <div className="crisis-banner">
          <AlertTriangle size={20} aria-hidden />
          <span>Immediate safety risk detected. Call 112 now if anyone may be in danger.</span>
        </div>
      ) : null}

      <div className="message-list" aria-live="polite">
        {messages.length === 0 ? (
          <div className="empty-chat">
            <HeartHandshake size={28} aria-hidden />
            <h2>What are you feeling right now?</h2>
            <div className="prompt-row">
              {starterPrompts.map((prompt) => (
                <button className="chip-button" key={prompt} onClick={() => setInput(prompt)}>
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((message) => (
            <article className={`message ${message.role}`} key={message._id || `${message.role}-${message.createdAt}`}>
              <div className="message-avatar">{message.role === "assistant" ? <Bot size={18} /> : <UserRound size={18} />}</div>
              <div className="message-body">
                <p>{message.content}</p>
                {message.nlp ? (
                  <div className="nlp-tags">
                    <span>{message.nlp.intent.replaceAll("_", " ")}</span>
                    <span>{message.nlp.doctorType}</span>
                    {message.nlp.languageHits.slice(0, 2).map((hit) => (
                      <span key={hit.code}>{hit.language}</span>
                    ))}
                  </div>
                ) : null}
                {message.role === "assistant" ? (
                  <div className="feedback-row">
                    <button onClick={() => sendFeedback(message, "helpful")}>Helpful</button>
                    <button onClick={() => sendFeedback(message, "not_helpful")}>Not helpful</button>
                    <button onClick={() => sendFeedback(message, "unsafe")}>Unsafe</button>
                  </div>
                ) : null}
              </div>
            </article>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {latestNlp?.quickActions?.length ? (
        <div className="quick-actions">
          {latestNlp.quickActions.map((action) => (
            <button key={action} onClick={() => setInput(action)}>
              <Stethoscope size={16} aria-hidden />
              {action}
            </button>
          ))}
        </div>
      ) : null}

      <form className="composer" onSubmit={submit}>
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Type anxiety, stress, sleep, panic, symptoms, or doctor question..."
          maxLength={2000}
        />
        <button className="send-button" disabled={sending || !input.trim()} title="Send" aria-label="Send">
          <Send size={18} aria-hidden />
        </button>
      </form>
      {error ? <p className="error-text">{error}</p> : null}
    </section>
  );
}
