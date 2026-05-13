"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { BarChart3, BookOpen, History, LogOut, MessageCircle, ShieldCheck } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";

const baseNav = [
  { href: "/chat", label: "Chat", icon: MessageCircle },
  { href: "/history", label: "History", icon: History },
  { href: "/resources", label: "Resources", icon: BookOpen },
  { href: "/admin", label: "Admin", icon: BarChart3 }
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { session, profile, logout } = useAuth();
  const nav = baseNav;

  return (
    <div className="app-frame">
      <aside className="sidebar">
        <Link className="brand" href="/chat">
          <span className="brand-mark">
            <ShieldCheck size={22} aria-hidden />
          </span>
          <span>
            <strong>MindCare NLP</strong>
            <small>College demo</small>
          </span>
        </Link>

        <nav className="nav-list" aria-label="Main navigation">
          {nav.map((item) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.href);
            return (
              <Link className={`nav-item ${active ? "active" : ""}`} href={item.href} key={item.href}>
                <Icon size={18} aria-hidden />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {session ? (
          <div className="account-box">
            <div>
              <strong>{profile?.displayName || session.displayName || session.email || session.phoneNumber || "Student"}</strong>
              <small>{profile?.role === "admin" ? "Admin" : "User"}</small>
            </div>
            <button className="icon-button" onClick={logout} title="Log out" aria-label="Log out">
              <LogOut size={18} aria-hidden />
            </button>
          </div>
        ) : (
          <div className="account-box">
            <div>
              <strong>Final demo</strong>
              <small>No login required</small>
            </div>
          </div>
        )}
      </aside>

      <main className="main-surface">{children}</main>
    </div>
  );
}
