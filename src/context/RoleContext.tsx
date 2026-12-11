"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { UserRole } from "@/lib/types";

const ROLE_STORAGE_KEY = "pilahcerdas:role";

interface RoleContextValue {
  role: UserRole;
  setRole: (role: UserRole) => void;
  toggleRole: () => void;
  isPengelola: boolean;
}

const RoleContext = createContext<RoleContextValue | null>(null);

export function RoleProvider({ children }: { children: ReactNode }) {
  const [role, setRoleState] = useState<UserRole>("warga");

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const saved = window.localStorage.getItem(ROLE_STORAGE_KEY);
        if (saved === "warga" || saved === "pengelola") {
          setRoleState(saved);
        }
      } catch {
        // Ignore storage access errors in restricted browsing contexts
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const setRole = useCallback((nextRole: UserRole) => {
    setRoleState(nextRole);
    try {
      window.localStorage.setItem(ROLE_STORAGE_KEY, nextRole);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const toggleRole = useCallback(() => {
    setRole(role === "warga" ? "pengelola" : "warga");
  }, [role, setRole]);

  const value = useMemo<RoleContextValue>(
    () => ({
      role,
      setRole,
      toggleRole,
      isPengelola: role === "pengelola",
    }),
    [role, setRole, toggleRole]
  );

  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
}

export function useRole(): RoleContextValue {
  const context = useContext(RoleContext);
  if (!context) {
    throw new Error("useRole must be used within a RoleProvider");
  }
  return context;
}
