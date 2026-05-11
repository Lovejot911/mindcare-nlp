"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAuth } from "@/components/AuthProvider";

export function Protected({ children, adminOnly = false }: { children: ReactNode; adminOnly?: boolean }) {
  const { session, profile, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !session) router.replace("/login");
  }, [loading, router, session]);

  if (loading) {
    return <div className="state-panel">Checking your session...</div>;
  }

  if (!session) {
    return <div className="state-panel">Redirecting to login...</div>;
  }

  if (profile?.status === "blocked") {
    return <div className="state-panel danger">This account is blocked. Please contact the administrator.</div>;
  }

  if (adminOnly && profile?.role !== "admin") {
    return <div className="state-panel danger">Admin access is required.</div>;
  }

  return <>{children}</>;
}
