"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, BarChart3, CheckCircle2, MessageSquare, RefreshCw, Users } from "lucide-react";
import {
  loadLocalFeedback,
  loadStoredSessions,
  markLocalRiskReviewed,
  messageNlp,
  type LocalStoredSession
} from "@/lib/local-chat-store";
import type { ChatMessage, Feedback } from "@/types/models";

const tabs = [
  { id: "overview", label: "Overview", icon: BarChart3 },
  { id: "risk", label: "Risk queue", icon: AlertTriangle },
  { id: "conversations", label: "Chats", icon: MessageSquare },
  { id: "users", label: "Users", icon: Users }
] as const;

type TabId = (typeof tabs)[number]["id"];

function breakdown(items: string[]) {
  const counts = items.reduce<Record<string, number>>((acc, item) => {
    acc[item] = (acc[item] || 0) + 1;
    return acc;
  }, {});

  return Object.entries(counts)
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
}

export function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [sessions, setSessions] = useState<LocalStoredSession[]>([]);
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [conversationDetail, setConversationDetail] = useState<LocalStoredSession | null>(null);
  const [note, setNote] = useState("");

  function loadAll() {
    const storedSessions = loadStoredSessions();
    setSessions(storedSessions);
    setFeedback(loadLocalFeedback());
    setConversationDetail((current) =>
      current ? storedSessions.find((session) => session._id === current._id) || null : current
    );
  }

  useEffect(() => {
    loadAll();
  }, []);

  const allMessages = useMemo(() => sessions.flatMap((session) => session.messages), [sessions]);
  const assistantMessages = useMemo(() => allMessages.filter((message) => message.role === "assistant"), [allMessages]);
  const riskFlags = useMemo(
    () =>
      assistantMessages.filter((message) => {
        const risk = message.nlp?.riskLevel;
        return risk === "high" || risk === "crisis";
      }),
    [assistantMessages]
  );

  const stats = [
    { label: "Users", value: 1 },
    { label: "Sessions", value: sessions.length },
    { label: "Messages", value: allMessages.length },
    { label: "High/Crisis", value: riskFlags.length }
  ];

  const intentBreakdown = breakdown(
    assistantMessages.map((message) => messageNlp(message)?.intent).filter(Boolean) as string[]
  );
  const languageBreakdown = breakdown(
    assistantMessages.flatMap((message) => messageNlp(message)?.languageHits.map((hit) => hit.language) || [])
  );

  function reviewRisk(messageId: string) {
    markLocalRiskReviewed(messageId, note);
    setNote("");
    loadAll();
  }

  return (
    <section className="page-stack">
      <header className="page-header row">
        <div>
          <span className="eyebrow">Admin</span>
          <h1>Analytics and safety review</h1>
          <p>Local demo dashboard. No login, Firebase Admin, or MongoDB is required.</p>
        </div>
        <button className="secondary-button compact-button" onClick={loadAll}>
          <RefreshCw size={16} aria-hidden />
          Refresh
        </button>
      </header>

      <div className="tab-bar" role="tablist">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              className={activeTab === tab.id ? "active" : ""}
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              role="tab"
            >
              <Icon size={16} aria-hidden />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === "overview" ? (
        <div className="admin-grid">
          {stats.map((stat) => (
            <article className="metric-card" key={stat.label}>
              <span>{stat.label}</span>
              <strong>{stat.value}</strong>
            </article>
          ))}

          <section className="admin-panel">
            <h2>Intent breakdown</h2>
            <div className="bar-list">
              {intentBreakdown.length ? (
                intentBreakdown.map((item) => (
                  <div key={item.label}>
                    <span>{item.label.replaceAll("_", " ")}</span>
                    <strong>{item.count}</strong>
                  </div>
                ))
              ) : (
                <p className="helper-text">No chat data yet.</p>
              )}
            </div>
          </section>

          <section className="admin-panel">
            <h2>Language hits</h2>
            <div className="bar-list">
              {languageBreakdown.length ? (
                languageBreakdown.map((item) => (
                  <div key={item.label}>
                    <span>{item.label}</span>
                    <strong>{item.count}</strong>
                  </div>
                ))
              ) : (
                <p className="helper-text">No language matches yet.</p>
              )}
            </div>
          </section>

          <section className="admin-panel wide">
            <h2>Latest feedback</h2>
            <div className="table-list">
              {feedback.length ? (
                feedback.map((item) => (
                  <div key={item._id || item.createdAt}>
                    <span>{item.rating}</span>
                    <p>{item.comment || "Saved locally"}</p>
                    <small>{new Date(item.createdAt).toLocaleString()}</small>
                  </div>
                ))
              ) : (
                <p className="helper-text">No feedback yet.</p>
              )}
            </div>
          </section>
        </div>
      ) : null}

      {activeTab === "risk" ? (
        <section className="admin-panel">
          <h2>Crisis-risk queue</h2>
          <div className="risk-list">
            {riskFlags.length ? (
              riskFlags.map((message) => (
                <article className="risk-item" key={message._id}>
                  <div className={`risk-pill ${message.nlp?.riskLevel || "high"}`}>
                    <AlertTriangle size={16} aria-hidden />
                    {message.nlp?.riskLevel}
                  </div>
                  <p>{message.content}</p>
                  <small>{new Date(message.createdAt).toLocaleString()}</small>
                  <textarea
                    placeholder="Admin note"
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    rows={2}
                  />
                  <button className="secondary-button compact-button" onClick={() => reviewRisk(String(message._id))}>
                    <CheckCircle2 size={16} aria-hidden />
                    Mark reviewed
                  </button>
                </article>
              ))
            ) : (
              <p className="helper-text">No high-risk messages yet.</p>
            )}
          </div>
        </section>
      ) : null}

      {activeTab === "conversations" ? (
        <div className="history-layout">
          <div className="session-list">
            {sessions.length ? (
              sessions.map((conversation) => (
                <button
                  className="session-row"
                  key={conversation._id}
                  onClick={() => setConversationDetail(conversation)}
                >
                  <span className={`risk-dot ${conversation.riskLevel}`} />
                  <span>
                    <strong>{conversation.title}</strong>
                    <small>{conversation.messageCount} messages</small>
                  </span>
                </button>
              ))
            ) : (
              <div className="state-panel">No conversations yet.</div>
            )}
          </div>
          <div className="history-detail">
            {conversationDetail ? (
              <>
                <div className="detail-header">
                  <div>
                    <h2>{conversationDetail.title}</h2>
                    <p>{conversationDetail.messageCount} messages</p>
                  </div>
                </div>
                <div className="compact-transcript">
                  {conversationDetail.messages.map((message: ChatMessage) => (
                    <article className={`message ${message.role}`} key={message._id || message.createdAt}>
                      <div className="message-body">
                        <p>{message.content}</p>
                        {message.nlp ? (
                          <div className="nlp-tags">
                            <span>{message.nlp.intent.replaceAll("_", " ")}</span>
                            <span>{message.nlp.riskLevel}</span>
                            <span>{message.nlp.doctorType}</span>
                          </div>
                        ) : null}
                      </div>
                    </article>
                  ))}
                </div>
              </>
            ) : (
              <div className="state-panel">Select a conversation.</div>
            )}
          </div>
        </div>
      ) : null}

      {activeTab === "users" ? (
        <section className="admin-panel">
          <h2>User management</h2>
          <div className="user-table">
            <div className="user-row">
              <span>
                <strong>Local Demo User</strong>
                <small>No login required for final submission</small>
              </span>
              <select value="admin" disabled>
                <option value="admin">Admin</option>
              </select>
              <select value="active" disabled>
                <option value="active">Active</option>
              </select>
            </div>
          </div>
        </section>
      ) : null}
    </section>
  );
}
