import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { isCrazyGamesStaticBuild } from "@/lib/runtime";
import { TRPCClientError } from "@trpc/client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { safeStorage } from "@/lib/safeStorage";

type UseAuthOptions = { redirectOnUnauthenticated?: boolean; redirectPath?: string };
type LocalUser = { id: number; openId: string; name: string; email: null; displayName: string; avatar: null; loginMethod: "local"; username: string; role: "user"; createdAt: Date; updatedAt: Date; lastSignedIn: Date };
const LOCAL_USER_KEY = "chaosdeck-local-player-v1";

function getLocalUser(): LocalUser {
  if (typeof window !== "undefined") {
    try {
      const stored = safeStorage.getItem("local", LOCAL_USER_KEY);
      if (stored) return JSON.parse(stored) as LocalUser;
    } catch {}
  }
  const suffix = Math.floor(Math.random() * 9000) + 1000;
  const name = typeof window !== "undefined" ? safeStorage.getItem("local", "crazygames-player-name") || `Pilot-${suffix}` : `Pilot-${suffix}`;
  const now = new Date();
  const user: LocalUser = { id: 1, openId: `local-${suffix}`, name, email: null, displayName: name, avatar: null, loginMethod: "local", username: name, role: "user", createdAt: now, updatedAt: now, lastSignedIn: now };
  try { safeStorage.setItem("local", LOCAL_USER_KEY, JSON.stringify(user)); } catch {}
  return user;
}

export function useAuth(options?: UseAuthOptions) {
  const { redirectOnUnauthenticated = false, redirectPath } = options ?? {};
  const staticBuild = isCrazyGamesStaticBuild;
  const utils = trpc.useUtils();
  const [localUser, setLocalUser] = useState<LocalUser | null>(() => staticBuild ? getLocalUser() : null);
  const meQuery = trpc.auth.me.useQuery(undefined, { enabled: !staticBuild, retry: false, refetchOnWindowFocus: false });
  const logoutMutation = trpc.auth.logout.useMutation({ onSuccess: () => utils.auth.me.setData(undefined, null) });

  const logout = useCallback(async () => {
    if (staticBuild) {
      try { safeStorage.removeItem("local", LOCAL_USER_KEY); } catch {}
      setLocalUser(getLocalUser());
      return;
    }
    try { await logoutMutation.mutateAsync(); } catch (error: unknown) {
      if (!(error instanceof TRPCClientError) || error.data?.code !== "UNAUTHORIZED") throw error;
    } finally {
      try { safeStorage.removeItem("session", "chaosdeck-session-cookie"); } catch {}
      utils.auth.me.setData(undefined, null);
      await utils.auth.me.invalidate();
    }
  }, [logoutMutation, staticBuild, utils]);

  const state = useMemo(() => {
    if (staticBuild) return { user: localUser, loading: false, error: null, isAuthenticated: Boolean(localUser) };
    try { safeStorage.setItem("local", "chaosdeck-user-info", JSON.stringify(meQuery.data)); } catch {}
    return { user: meQuery.data ?? null, loading: meQuery.isLoading || logoutMutation.isPending, error: meQuery.error ?? logoutMutation.error ?? null, isAuthenticated: Boolean(meQuery.data) };
  }, [localUser, staticBuild, meQuery.data, meQuery.error, meQuery.isLoading, logoutMutation.error, logoutMutation.isPending]);

  useEffect(() => {
    if (staticBuild || !redirectOnUnauthenticated || meQuery.isLoading || logoutMutation.isPending || state.user || typeof window === "undefined") return;
    if (redirectPath && window.location.pathname === redirectPath) return;
    if (redirectPath) window.location.href = redirectPath; else startLogin();
  }, [redirectOnUnauthenticated, redirectPath, staticBuild, logoutMutation.isPending, meQuery.isLoading, state.user]);

  return { ...state, refresh: () => meQuery.refetch(), logout };
}
