import { useCallback, useEffect, useRef, useState } from 'react';
import { customerApi } from '../lib/api';
import type { CustomerUser } from '../types/database';

interface CustomerAuthState {
  user: CustomerUser | null;
  accessToken: string | null;
  isConfigured: boolean;
  loading: boolean;
  authError: string | null;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  register: (
    fullName: string,
    email: string,
    password: string
  ) => Promise<{
    error: string | null;
    requiresEmailVerification?: boolean;
    message?: string | null;
  }>;
  signOut: () => Promise<void>;
}

export function useCustomerAuth(): CustomerAuthState {
  const [user, setUser] = useState<CustomerUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isConfigured, setIsConfigured] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const tokenRef = useRef<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function checkSession() {
      try {
        const res = await customerApi.getSession(tokenRef.current);
        if (!mounted) return;
        setIsConfigured(res.configured);
        setUser(res.user);
        setAuthError(res.authError);
      } catch (err) {
        if (mounted) {
          setAuthError(
            err instanceof Error ? err.message : 'Unable to check customer session.'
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
        const res = await customerApi.login(email.trim(), password);
        tokenRef.current = res.accessToken;
        setAccessToken(res.accessToken);
        setUser(res.user);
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

  const register = useCallback(
    async (
      fullName: string,
      email: string,
      password: string
    ): Promise<{
      error: string | null;
      requiresEmailVerification?: boolean;
      message?: string | null;
    }> => {
      setAuthError(null);
      setLoading(true);

      try {
        const res = await customerApi.register(fullName.trim(), email.trim(), password);
        if (res.accessToken && res.user) {
          tokenRef.current = res.accessToken;
          setAccessToken(res.accessToken);
          setUser(res.user);
        }
        return {
          error: null,
          requiresEmailVerification: res.requiresEmailVerification,
          message: res.message,
        };
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to create customer account.';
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
    setAuthError(null);
    try {
      await customerApi.logout(currentToken);
    } catch {
      // Memory session is already cleared
    }
  }, []);

  return {
    user,
    accessToken,
    isConfigured,
    loading,
    authError,
    signIn,
    register,
    signOut,
  };
}
