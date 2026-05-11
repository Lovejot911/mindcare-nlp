"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, BarChart3, CheckCircle2, MessageSquare, RefreshCw, Users } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { apiFetch } from "@/lib/client-api";
import type { AppUser, ChatMessage, ChatSession, Feedback, RiskLevel, UserRole, UserStatus } from "@/types/models";

type Analytics = {
  counts: { users: number; sessions: number; messages: number; feedback: number };
  risk: { crisis: number; high: number };
  intentBreakdown: { _id: string; count: number }[];
  languageBreakdown: { _id: string; count: number }[];
  latestFeedback: Feedback[];
  recentRiskMessages: ChatMessage[];
};

type ConversationSummary = ChatSession & { user?: AppUser | null };
type ConversationDetail = { session: ChatSession; user: AppUser | null; messages: ChatMessage[] };

const tabs = [
  { id: "overview", label: "Overview", icon: BarChart3 },
  { id: "risk", label: "Risk queue", icon: AlertTriangle },
  { id: "conversations", label: "Chats", icon: MessageSquare },
  { id: "users", label: "Users", icon: Users }
] as const;

type TabId = (typeof tabs)[number]["id"];

export function AdminDashboard() {
  const { getToken } = useAuth();
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [riskFlags, setRiskFlags] = useState<ChatMessage[]>([]);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [conversationDetail, setConversationDetail] = useState<ConversationDetail | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const stats = useMemo(
    () => [
      { label: "Users", value: analytics?.counts.users ?? 0 },
      { label: "Sessions", value: analytics?.counts.sessions ?? 0 },
      { label: "Messages", value: analytics?.counts.messages ?? 0 },
      { label: "High/Crisis", value: (analytics?.risk.high ?? 0) + (analytics?.risk.crisis ?? 0) }
    ],
    [analytics]
  );

  async function loadAll() {
    setLoading(true);
    setError(null);
    try {
      const [analyticsPayload, usersPayload, riskPayload, conversationsPayload] = await Promise.all([
        apiFetch<Analytics>("/api/admin/analytics", getToken),
        apiFetch<{ users: AppUser[] }>("/api/admin/users", getToken),
        apiFetch<{ riskFlags: ChatMessage[] }>("/api/admin/risk-flags", getToken),
        apiFetch<{ conversations: ConversationSummary[] }>("/api/admin/conversations", getToken)
      ]);
      setAnalytics(analyticsPayload);
      setUsers(usersPayload.users);
      setRiskFlags(riskPayload.riskFlags);
      setConversations(conversationsPayload.conversations);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load admin dashboard.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function updateUser(userId: string, update: { role?: UserRole; status?: UserStatus }) {
    await apiFetch("/api/admin/users", getToken, {
      method: "PATCH",
      body: JSON.stringify({ userId, ...update })
    });
    await loadAll();
  }

  async function reviewRisk(messageId: string) {
    await apiFetch("/api/admin/risk-flags", getToken, {
      method: "PATCH",
      body: JSON.stringify({ messageId, adminNote: note })
    });
    setNote("");
    await loadAll();
  }

  async function openConversation(sessionId: string) {
    try {
      const payload = await apiFetch<ConversationDetail>(`/api/admin/conversations?sessionId=${sessionId}`, getToken);
      setConversationDetail(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load conversation.");
    }
  }

  return (
    <section className="page-stack">
      <header className="page-header row">
        <div>
          <span className="eyebrow">Admin</span>
          <h1>Analytics and safety review</h1>
          <p>Review usage, users, feedback, conversations, and high-risk messages.</p>
        </div>
        <button className="secondary-button compact-button" onClick={loadAll} disabled={loading}>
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

      {error ? <p className="error-text">{error}</p> : null}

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
              {analytics?.intentBreakdown.map((item) => (
                <div key={item._id}>
                  <span>{item._id.replaceAll("_", " ")}</span>
                  <strong>{item.count}</strong>
                </div>
              ))}
            </div>
          </section>

          <section className="admin-panel">
            <h2>Language hits</h2>
            <div className="bar-list">
              {analytics?.languageBreakdown.map((item) => (
                <div key={item._id}>
                  <span>{item._id}</span>
                  <strong>{item.count}</strong>
                </div>
              ))}
            </div>
          </section>

          <section className="admin-panel wide">
            <h2>Latest feedback</h2>
            <div className="table-list">
              {analytics?.latestFeedback.map((item) => (
                <div key={item._id || item.createdAt}>
                  <span>{item.rating}</span>
                  <p>{item.comment || "No comment"}</p>
                  <small>{new Date(item.createdAt).toLocaleString()}</small>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : null}

      {activeTab === "risk" ? (
        <section className="admin-panel">
          <h2>Crisis-risk queue</h2>
          <div className="risk-list">
            {riskFlags.map((message) => (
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
            ))}
          </div>
        </section>
      ) : null}

      {activeTab === "conversations" ? (
        <div className="history-layout">
          <div className="session-list">
            {conversations.map((conversation) => (
              <button
                className="session-row"
                key={conversation._id}
                onClick={() => openConversation(String(conversation._id))}
              >
                <span className={`risk-dot ${conversation.riskLevel as RiskLevel}`} />
                <span>
                  <strong>{conversation.title}</strong>
                  <small>{conversation.user?.email || conversation.user?.phoneNumber || conversation.userId}</small>
                </span>
              </button>
            ))}
          </div>
          <div className="history-detail">
            {conversationDetail ? (
              <>
                <div className="detail-header">
                  <div>
                    <h2>{conversationDetail.session.title}</h2>
                    <p>{conversationDetail.user?.email || conversationDetail.user?.phoneNumber || "Unknown user"}</p>
                  </div>
                </div>
                <div className="compact-transcript">
                  {conversationDetail.messages.map((message) => (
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
            {users.map((user) => (
              <div className="user-row" key={user._id}>
                <span>
                  <strong>{user.displayName || user.email || user.phoneNumber || user.uid}</strong>
                  <small>{user.email || user.phoneNumber || user.provider}</small>
                </span>
                <select value={user.role} onChange={(event) => updateUser(String(user._id), { role: event.target.value as UserRole })}>
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                </select>
                <select
                  value={user.status}
                  onChange={(event) => updateUser(String(user._id), { status: event.target.value as UserStatus })}
                >
                  <option value="active">Active</option>
                  <option value="blocked">Blocked</option>
                </select>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </section>
  );
}
