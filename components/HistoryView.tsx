"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CalendarDays, MessageCircle, ShieldAlert } from "lucide-react";
import { getStoredSession, loadStoredSessions, type LocalStoredSession } from "@/lib/local-chat-store";
import type { ChatMessage, ChatSession } from "@/types/models";

type SessionResponse = { session: ChatSession; messages: ChatMessage[] };

export function HistoryView() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [selected, setSelected] = useState<SessionResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSessions(loadStoredSessions());
  }, []);

  function loadSession(sessionId: string) {
    try {
      const stored = getStoredSession(sessionId) as LocalStoredSession | null;
      if (!stored) throw new Error("Session was not found on this browser.");
      setSelected({ session: stored, messages: stored.messages });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load session.");
    }
  }

  return (
    <section className="page-stack">
      <header className="page-header">
        <span className="eyebrow">History</span>
        <h1>Your saved chat sessions</h1>
        <p>Sessions are saved in this browser for the final demo.</p>
      </header>

      {error ? <p className="error-text">{error}</p> : null}

      <div className="history-layout">
        <div className="session-list">
          {sessions.length === 0 ? <div className="state-panel">No sessions yet.</div> : null}
          {sessions.map((session) => (
            <button className="session-row" key={session._id} onClick={() => loadSession(String(session._id))}>
              <span className={`risk-dot ${session.riskLevel}`} />
              <span>
                <strong>{session.title}</strong>
                <small>
                  <CalendarDays size={14} aria-hidden />
                  {new Date(session.updatedAt).toLocaleString()}
                </small>
              </span>
            </button>
          ))}
        </div>

        <div className="history-detail">
          {selected ? (
            <>
              <div className="detail-header">
                <div>
                  <h2>{selected.session.title}</h2>
                  <p>{selected.messages.length} messages</p>
                </div>
                <Link className="secondary-button compact-button" href={`/chat?sessionId=${selected.session._id}`}>
                  <MessageCircle size={16} aria-hidden />
                  Continue
                </Link>
              </div>

              {selected.session.riskLevel === "high" || selected.session.riskLevel === "crisis" ? (
                <div className="inline-alert">
                  <ShieldAlert size={18} aria-hidden />
                  <span>Risk level: {selected.session.riskLevel}</span>
                </div>
              ) : null}

              <div className="compact-transcript">
                {selected.messages.map((message) => (
                  <article key={message._id || message.createdAt} className={`message ${message.role}`}>
                    <div className="message-body">
                      <p>{message.content}</p>
                    </div>
                  </article>
                ))}
              </div>
            </>
          ) : (
            <div className="state-panel">Select a session to review it.</div>
          )}
        </div>
      </div>
    </section>
  );
}
