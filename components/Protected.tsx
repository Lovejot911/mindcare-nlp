"use client";

import type { ReactNode } from "react";

export function Protected({ children, adminOnly = false }: { children: ReactNode; adminOnly?: boolean }) {
  void adminOnly;
  return <>{children}</>;
}
