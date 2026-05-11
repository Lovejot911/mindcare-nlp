export type UserRole = "user" | "admin";

export type UserStatus = "active" | "blocked";

export type RiskLevel = "low" | "moderate" | "high" | "crisis";

export type ChatIntent =
  | "anxiety_info"
  | "depression_info"
  | "symptom_check"
  | "panic_grounding"
  | "doctor_recommendation"
  | "self_care"
  | "crisis_self_harm"
  | "sleep_support"
  | "stress_support"
  | "unknown";

export type DoctorType =
  | "counselor"
  | "clinical psychologist"
  | "psychiatrist"
  | "general physician"
  | "emergency care"
  | "not required";

export interface AppUser {
  _id?: string;
  uid: string;
  email?: string | null;
  phoneNumber?: string | null;
  displayName?: string | null;
  photoURL?: string | null;
  role: UserRole;
  status: UserStatus;
  provider: "google" | "phone" | "demo" | "unknown";
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string;
}

export interface ChatSession {
  _id?: string;
  userId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  lastMessagePreview: string;
  messageCount: number;
  riskLevel: RiskLevel;
}

export interface LanguageHit {
  language: string;
  code: string;
  matched: string[];
}

export interface NlpResult {
  intent: ChatIntent;
  riskLevel: RiskLevel;
  sentimentScore: number;
  confidence: number;
  symptoms: string[];
  matchedTerms: string[];
  languageHits: LanguageHit[];
  doctorType: DoctorType;
  safetyFlags: string[];
  response: string;
  quickActions: string[];
}

export interface ChatMessage {
  _id?: string;
  sessionId: string;
  userId: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  nlp?: NlpResult;
  riskReviewStatus?: "new" | "reviewed";
  reviewedAt?: string;
  reviewedBy?: string;
  adminNote?: string;
}

export interface Feedback {
  _id?: string;
  userId: string;
  sessionId?: string;
  messageId?: string;
  rating: "helpful" | "not_helpful" | "unsafe" | "other";
  comment?: string;
  createdAt: string;
}

export interface AdminAuditLog {
  _id?: string;
  adminUserId: string;
  action: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface AuthClaims {
  uid: string;
  email?: string | null;
  phoneNumber?: string | null;
  displayName?: string | null;
  photoURL?: string | null;
  provider?: AppUser["provider"];
}
