"use client";

import { useEffect, useMemo, useState } from "react";
import { authStorage } from "@/services/auth-storage";
import { fetchProfile, mergeProfileData } from "@/services/auth-service";
import type { SignupPayload, UserProfile } from "@/types/user";

export function useAuth() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const storedToken = authStorage.getToken();
    const storedUser = authStorage.getUser();
    setToken(storedToken);
    setUser(storedUser);
    setIsReady(true);
  }, []);

  const isAuthenticated = useMemo(() => Boolean(token), [token]);

  async function refreshProfile(backupData?: SignupPayload): Promise<UserProfile | null> {
    const currentToken = authStorage.getToken();
    if (!currentToken) return null;

    try {
      const profile = await fetchProfile(currentToken);
      const merged = backupData
        ? mergeProfileData(backupData, { email: backupData.email, name: backupData.name }, profile)
        : {
            name: profile.user.name,
            email: profile.user.email,
            phone: profile.user.phone,
            isDriver: false,
            carbonSavedKg: 32.4,
          };
      setUser(merged);
      authStorage.setUser(merged);
      return merged;
    } catch {
      return user;
    }
  }

  function saveSession(nextToken: string, nextUser: UserProfile) {
    authStorage.setToken(nextToken);
    authStorage.setUser(nextUser);
    setToken(nextToken);
    setUser(nextUser);
  }

  function logout() {
    authStorage.clearSession();
    setToken(null);
    setUser(null);
  }

  return {
    token,
    user,
    isReady,
    isAuthenticated,
    saveSession,
    logout,
    refreshProfile,
  };
}
