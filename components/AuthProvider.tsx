"use client";

import {
  ConfirmationResult,
  RecaptchaVerifier,
  User,
  onAuthStateChanged,
  signInWithPhoneNumber,
  signOut as firebaseSignOut
} from "firebase/auth";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { firebaseAuth, hasFirebaseClientConfig } from "@/lib/firebase/client";
import type { AppUser } from "@/types/models";

type ClientSession = {
  uid: string;
  email?: string | null;
  phoneNumber?: string | null;
  displayName?: string | null;
  photoURL?: string | null;
  provider: "phone" | "unknown";
};

type AuthContextValue = {
  session: ClientSession | null;
  profile: AppUser | null;
  loading: boolean;
  error: string | null;
  hasFirebaseConfig: boolean;
  sendPhoneOtp: (phoneNumber: string) => Promise<void>;
  confirmPhoneOtp: (code: string, inviteCode?: string) => Promise<void>;
  logout: () => Promise<void>;
  getToken: () => Promise<string>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function firebaseProvider(user: User): ClientSession["provider"] {
  const providerId = user.providerData[0]?.providerId || "";
  if (providerId.includes("phone")) return "phone";
  return "unknown";
}

function toClientSession(user: User): ClientSession {
  return {
    uid: user.uid,
    email: user.email,
    phoneNumber: user.phoneNumber,
    displayName: user.displayName,
    photoURL: user.photoURL,
    provider: firebaseProvider(user)
  };
}

async function syncProfile(token: string, inviteCode?: string) {
  const response = await fetch("/api/auth/sync-profile", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ inviteCode })
  });
  const payload = (await response.json().catch(() => ({}))) as { user?: AppUser; error?: string };
  if (!response.ok || !payload.user) throw new Error(payload.error || "Could not sync profile.");
  return payload.user;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<ClientSession | null>(null);
  const [profile, setProfile] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null);

  const getToken = useCallback(async () => {
    if (!firebaseAuth?.currentUser) throw new Error("Please log in first.");
    return firebaseAuth.currentUser.getIdToken();
  }, []);

  const syncFirebaseUser = useCallback(async (user: User, inviteCode?: string) => {
    const token = await user.getIdToken();
    const nextProfile = await syncProfile(token, inviteCode);
    setSession(toClientSession(user));
    setProfile(nextProfile);
  }, []);

  useEffect(() => {
    if (!firebaseAuth) {
      setLoading(false);
      return;
    }

    return onAuthStateChanged(firebaseAuth, (user) => {
      if (!user) {
        setSession(null);
        setProfile(null);
        setLoading(false);
        return;
      }
      syncFirebaseUser(user)
        .catch((err: Error) => setError(err.message))
        .finally(() => setLoading(false));
    });
  }, [syncFirebaseUser]);

  const sendPhoneOtp = useCallback(async (phoneNumber: string) => {
    setError(null);
    if (!firebaseAuth) throw new Error("Firebase client config is missing.");
    const verifier = new RecaptchaVerifier(firebaseAuth, "recaptcha-container", { size: "invisible" });
    const result = await signInWithPhoneNumber(firebaseAuth, phoneNumber, verifier);
    setConfirmation(result);
  }, []);

  const confirmPhoneOtp = useCallback(
    async (code: string, inviteCode?: string) => {
      setError(null);
      if (!confirmation) throw new Error("Send OTP first.");
      setLoading(true);
      try {
        const result = await confirmation.confirm(code);
        await syncFirebaseUser(result.user, inviteCode);
      } catch (err) {
        setError(err instanceof Error ? err.message : "OTP login failed.");
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [confirmation, syncFirebaseUser]
  );

  const logout = useCallback(async () => {
    if (firebaseAuth?.currentUser) await firebaseSignOut(firebaseAuth);
    setSession(null);
    setProfile(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      profile,
      loading,
      error,
      hasFirebaseConfig: hasFirebaseClientConfig,
      sendPhoneOtp,
      confirmPhoneOtp,
      logout,
      getToken
    }),
    [session, profile, loading, error, sendPhoneOtp, confirmPhoneOtp, logout, getToken]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider.");
  return context;
}
