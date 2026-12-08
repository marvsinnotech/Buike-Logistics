import { useCallback, useEffect, useRef, useState } from 'react';
import { adminApi } from '../lib/api';
import type { AuthUser } from '../types/database';

interface AdminAuthState {
  user: AuthUser | null;
  accessToken: string | null;
  isAdmin: boolean;
  isConfigured: boolean;
  loading: boolean;
  authError: string | null;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

export function useAdminAuth(): AdminAuthState {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [isConfigured, setIsConfigured] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const tokenRef = useRef<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function checkSession() {
      try {
        const res = await adminApi.getSession(tokenRef.current);
        if (!mounted) return;
        setIsConfigured(res.configured);
        setUser(res.user);
        setIsAdmin(res.isAdmin);
        setAuthError(res.authError);
      } catch (err) {
        if (mounted) {
          setAuthError(
            err instanceof Error ? err.message : 'Unable to check current session.'
          );
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    checkSession();

    return () => {
      mounted = false;
    };
  }, []);

  const signIn = useCallback(
    async (email: string, password: string): Promise<{ error: string | null }> => {
      setAuthError(null);
      setLoading(true);

      try {
        const res = await adminApi.login(email.trim(), password);
        tokenRef.current = res.accessToken;
        setAccessToken(res.accessToken);
        setUser(res.user);
        setIsAdmin(res.isAdmin);
        setAuthError(res.authError);
        return { error: null };
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to sign in right now.';
        return { error: message };
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const signOut = useCallback(async () => {
    const currentToken = tokenRef.current;
    tokenRef.current = null;
    setAccessToken(null);
    setUser(null);
    setIsAdmin(false);
    setAuthError(null);
    try {
      await adminApi.logout(currentToken);
    } catch {
      // Memory session is already cleared
    }
  }, []);

  return {
    user,
    accessToken,
    isAdmin,
    isConfigured,
    loading,
    authError,
    signIn,
    signOut,
  };
}
