import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  getCurrentSession,
  requestPasswordReset as requestResetService,
  signInWithPassword,
  signOut as signOutService,
  subscribeToAuthChanges,
  updatePassword as updatePasswordService,
  type AuthSessionData,
} from '../services/authService';
import type { Profile, Workspace, WorkspaceRole } from '../types';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated' | 'no_workspace';

interface AuthContextValue {
  status: AuthStatus;
  user: Profile | null;
  workspace: Workspace | null;
  role: WorkspaceRole | null;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<void>;
  logout: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function deriveStatus(session: AuthSessionData | null): AuthStatus {
  if (!session) return 'unauthenticated';
  if (!session.hasActiveMembership || !session.workspace || !session.role) {
    return 'no_workspace';
  }
  return 'authenticated';
}

/**
 * Manages authentication session state, workspace membership lookup, and auth actions.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSessionData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    getCurrentSession()
      .then((data) => {
        if (active) {
          setSession(data);
        }
      })
      .catch(() => {
        if (active) {
          setSession(null);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    const unsubscribe = subscribeToAuthChanges((nextSession) => {
      if (active) {
        setSession(nextSession);
        setLoading(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const login = useCallback(async (email: string, password: string, rememberMe = true) => {
    const nextSession = await signInWithPassword(email, password, rememberMe);
    setSession(nextSession);
  }, []);

  const logout = useCallback(async () => {
    await signOutService();
    setSession(null);
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    await requestResetService(email);
  }, []);

  const updatePassword = useCallback(async (newPassword: string) => {
    await updatePasswordService(newPassword);
  }, []);

  const status: AuthStatus = loading ? 'loading' : deriveStatus(session);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user: session?.user ?? null,
      workspace: session?.workspace ?? null,
      role: session?.role ?? null,
      login,
      logout,
      requestPasswordReset,
      updatePassword,
    }),
    [status, session, login, logout, requestPasswordReset, updatePassword]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Returns the active authentication state and auth actions.
 */
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
