"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { authClient } from "@/lib/auth-client";
import { apiFetch, clearCachedToken } from "@/lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { data: sessionData, isPending: sessionPending } = authClient.useSession();
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);

  const loadProfile = useCallback(async () => {
    if (!sessionData?.user) {
      setProfile(null);
      setProfileLoading(false);
      return;
    }
    setProfileLoading(true);
    try {
      const res = await apiFetch("/api/profile", { auth: true });
      setProfile(res.data);
    } catch {
      setProfile({
        id: sessionData.user.id,
        name: sessionData.user.name,
        email: sessionData.user.email,
        image: sessionData.user.image || "",
        role: sessionData.user.role || "customer",
        isActive: true,
      });
    } finally {
      setProfileLoading(false);
    }
  }, [sessionData?.user?.id]);

  useEffect(() => {
    if (!sessionPending) {
      loadProfile();
    }
  }, [sessionPending, loadProfile]);

  const logout = async () => {
    clearCachedToken();
    await authClient.signOut();
    setProfile(null);
  };

  const loading = sessionPending || (Boolean(sessionData?.user) && profileLoading);

  return (
    <AuthContext.Provider
      value={{
        user: profile,
        loading,
        refreshProfile: loadProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
