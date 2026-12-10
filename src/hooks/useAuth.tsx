import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  AuthError,
  changeAccountPassword as changePasswordService,
  getCurrentSession,
  requestPasswordReset as requestResetService,
  signIn,
  signOut as signOutService,
  subscribeToAuthChanges,
  updateAccountProfile as updateProfileService,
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
  login: (
    email: string,
    password: string,
    selectedRole: WorkspaceRole,
    rememberMe?: boolean
  ) => Promise<void>;
  logout: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  updateProfile: (updates: {
    full_name: string;
    phone?: string;
    department?: string;
    job_title?: string;
  }) => Promise<void>;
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
  const suppressAuthChangeRef = useRef(false);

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
      if (active && !suppressAuthChangeRef.current) {
        setSession(nextSession);
        setLoading(false);
      }
    });

    return () => {
      active = false;
      unsubscribe.unsubscribe();
    };
  }, []);

  const login = useCallback(
    async (
      email: string,
      password: string,
      selectedRole: WorkspaceRole,
      rememberMe = false
    ) => {
      suppressAuthChangeRef.current = true;
      try {
        const nextSession = await signIn(email, password, rememberMe);
        if (nextSession.role !== selectedRole) {
          const message =
            nextSession.role === 'Member'
              ? 'This account is a team member account. Please select Team Member to log in.'
              : 'This account is a creative owner account. Please select Creative Owner to log in.';
          try {
            await signOutService();
          } finally {
            setSession(null);
          }
          throw new AuthError(message);
        }
        setSession(nextSession);
      } finally {
        suppressAuthChangeRef.current = false;
      }
    },
    []
  );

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

  const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    await changePasswordService(currentPassword, newPassword);
  }, []);

  const updateProfile = useCallback(
    async (updates: {
      full_name: string;
      phone?: string;
      department?: string;
      job_title?: string;
    }) => {
      const nextSession = await updateProfileService(updates);
      setSession(nextSession);
    },
    []
  );

  const status: AuthStatus = loading ? 'loading' : deriveStatus(session);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user: session?.profile ?? null,
      workspace: session?.workspace ?? null,
      role: session?.role ?? null,
      login,
      logout,
      requestPasswordReset,
      updatePassword,
      changePassword,
      updateProfile,
    }),
    [
      status,
      session,
      login,
      logout,
      requestPasswordReset,
      updatePassword,
      changePassword,
      updateProfile,
    ]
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
