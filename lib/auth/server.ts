import type { NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { getFirebaseAdminAuth, hasFirebaseAdminConfig } from "@/lib/auth/admin";
import { getDb } from "@/lib/db/mongodb";
import { serializeDoc } from "@/lib/db/serialize";
import { nowIso } from "@/lib/time";
import type { AppUser, AuthClaims } from "@/types/models";

export class HttpError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function parseBearerToken(request: NextRequest) {
  const header = request.headers.get("authorization") || "";
  const [scheme, token] = header.split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token) {
    throw new HttpError(401, "Missing Firebase ID token.");
  }
  return token;
}

function decodeUnverifiedJwt(token: string): AuthClaims {
  const [, payload] = token.split(".");
  if (!payload) throw new HttpError(401, "Invalid demo token.");
  const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Record<string, unknown>;
  const uid = typeof decoded.uid === "string" ? decoded.uid : typeof decoded.sub === "string" ? decoded.sub : "";
  if (!uid) throw new HttpError(401, "Demo token is missing uid.");

  return {
    uid,
    email: typeof decoded.email === "string" ? decoded.email : null,
    phoneNumber: typeof decoded.phone_number === "string" ? decoded.phone_number : null,
    displayName: typeof decoded.name === "string" ? decoded.name : "Demo Student",
    photoURL: typeof decoded.picture === "string" ? decoded.picture : null,
    provider: "unknown"
  };
}

export async function verifyRequestAuth(request: NextRequest): Promise<AuthClaims> {
  const token = parseBearerToken(request);
  const adminAuth = getFirebaseAdminAuth();

  if (adminAuth) {
    const decoded = await adminAuth.verifyIdToken(token);
    return {
      uid: decoded.uid,
      email: decoded.email ?? null,
      phoneNumber: decoded.phone_number ?? null,
      displayName: decoded.name ?? null,
      photoURL: decoded.picture ?? null,
      provider: "unknown"
    };
  }

  const allowUnverified =
    process.env.ALLOW_UNVERIFIED_FIREBASE_TOKENS === "true" || process.env.NODE_ENV !== "production";

  if (!allowUnverified) {
    throw new HttpError(
      500,
      "Firebase Admin SDK is not configured. Add FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY."
    );
  }

  if (!hasFirebaseAdminConfig()) {
    return decodeUnverifiedJwt(token);
  }

  throw new HttpError(401, "Could not verify Firebase token.");
}

export function isAdminEmail(email?: string | null) {
  if (!email) return false;
  const allowed = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes(email.toLowerCase());
}

export function isAdminPhone(phoneNumber?: string | null) {
  if (!phoneNumber) return false;
  const allowed = (process.env.ADMIN_PHONE_NUMBERS || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  return allowed.includes(phoneNumber);
}

export async function findOrCreateUser(claims: AuthClaims, inviteCode?: string): Promise<AppUser> {
  const db = await getDb();
  const now = nowIso();
  const inviteMatches = Boolean(process.env.ADMIN_INVITE_CODE && inviteCode === process.env.ADMIN_INVITE_CODE);
  const envAdmin = isAdminEmail(claims.email) || isAdminPhone(claims.phoneNumber);
  const existing = await db.collection<AppUser>("users").findOne({ uid: claims.uid });
  const provider = claims.provider || (claims.phoneNumber ? "phone" : "unknown");

  if (!existing) {
    const user: Omit<AppUser, "_id"> = {
      uid: claims.uid,
      email: claims.email ?? null,
      phoneNumber: claims.phoneNumber ?? null,
      displayName: claims.displayName ?? null,
      photoURL: claims.photoURL ?? null,
      role: envAdmin || inviteMatches ? "admin" : "user",
      status: "active",
      provider,
      createdAt: now,
      updatedAt: now,
      lastLoginAt: now
    };

    const result = await db.collection("users").insertOne(user);
    return serializeDoc({ ...user, _id: result.insertedId.toString() });
  }

  const nextRole = existing.role === "admin" || envAdmin || inviteMatches ? "admin" : existing.role;
  await db.collection("users").updateOne(
    { _id: new ObjectId(existing._id) },
    {
      $set: {
        email: claims.email ?? existing.email ?? null,
        phoneNumber: claims.phoneNumber ?? existing.phoneNumber ?? null,
        displayName: claims.displayName ?? existing.displayName ?? null,
        photoURL: claims.photoURL ?? existing.photoURL ?? null,
        role: nextRole,
        provider,
        updatedAt: now,
        lastLoginAt: now
      }
    }
  );

  return serializeDoc({ ...existing, role: nextRole, provider, updatedAt: now, lastLoginAt: now });
}

export async function getCurrentUser(request: NextRequest): Promise<AppUser> {
  const claims = await verifyRequestAuth(request);
  const user = await findOrCreateUser(claims);
  if (user.status === "blocked") {
    throw new HttpError(403, "This account is blocked. Contact the administrator.");
  }
  return user;
}

export async function requireAdmin(request: NextRequest): Promise<AppUser> {
  const user = await getCurrentUser(request);
  if (user.role !== "admin") {
    throw new HttpError(403, "Admin access is required.");
  }
  return user;
}

export function jsonError(error: unknown) {
  if (error instanceof HttpError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  const message = error instanceof Error ? error.message : "Unexpected server error.";
  return Response.json({ error: message }, { status: 500 });
}
