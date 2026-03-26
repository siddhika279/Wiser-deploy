"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { UserProfile } from "@/types/user";
import { authStorage } from "@/services/auth-storage";
import { fetchProfile } from "@/services/auth-service";

type AuthContextValue = {
  token: string | null;
  user: UserProfile | null;
  isReady: boolean;
  isAuthenticated: boolean;
  setSession: (token: string, user: UserProfile) => void;
  refreshUser: () => Promise<UserProfile | null>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    setToken(authStorage.getToken());
    setUser(authStorage.getUser());
    setIsReady(true);
  }, []);

  const isAuthenticated = useMemo(() => Boolean(token), [token]);

  function setSession(nextToken: string, nextUser: UserProfile) {
    authStorage.setToken(nextToken);
    authStorage.setUser(nextUser);
    setToken(nextToken);
    setUser(nextUser);
  }

  async function refreshUser(): Promise<UserProfile | null> {
    const currentToken = authStorage.getToken();
    if (!currentToken) return null;
    const profile = await fetchProfile(currentToken);
    const merged: UserProfile = {
      name: profile.user.name,
      email: profile.user.email,
      phone: profile.user.phone,
      gender: profile.user.gender ?? user?.gender,
      isDriver: Boolean(profile.user.isDriver ?? user?.isDriver ?? false),
      carbonSavedKg: user?.carbonSavedKg ?? 32.4,
    };
    authStorage.setUser(merged);
    setUser(merged);
    setToken(currentToken);
    return merged;
  }

  function logout() {
    authStorage.clearSession();
    setToken(null);
    setUser(null);
  }

  const value: AuthContextValue = {
    token,
    user,
    isReady,
    isAuthenticated,
    setSession,
    refreshUser,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuthContext must be used within AuthProvider");
  return ctx;
}

