"use client";

/**
 * Mock session for the account-ready preview.
 * Real authentication activates with the database phase (Auth.js);
 * until then login is optional and demo data stays open.
 */

import { useEffect, useState } from "react";

export type Role = "broker" | "tenant" | "admin";

export interface Session {
  role: Role;
  identifier: string;
  name?: string;
  loginAt: string;
}

const KEY = "varakhata-session";

export function saveSession(s: Session) {
  localStorage.setItem(KEY, JSON.stringify(s));
  window.dispatchEvent(new Event("varakhata-session"));
}

export function clearSession() {
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event("varakhata-session"));
}

export function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  useEffect(() => {
    const sync = () => setSession(readSession());
    sync();
    window.addEventListener("varakhata-session", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("varakhata-session", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return session;
}

export const roleHome: Record<Role, string> = {
  broker: "/dashboard",
  tenant: "/tenant",
  admin: "/admin",
};
