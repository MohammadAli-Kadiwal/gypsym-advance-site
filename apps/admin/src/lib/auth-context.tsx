'use client';

import * as React from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { getAuthToken } from './api';
import { authService } from '@/services/auth.service';

export type RoleType =
  | 'SUPER_ADMIN'
  | 'SYSTEM_ADMIN'
  | 'CONTENT_EDITOR'
  | 'RECRUITER'
  | 'AUDITOR'
  | 'ADMIN'
  | 'EDITOR'
  | 'AUTHOR'
  | 'VIEWER';

export const ROLE_PERMISSIONS: Record<RoleType, string[]> = {
  SUPER_ADMIN: ['*'],
  SYSTEM_ADMIN: [
    'content:read',
    'content:write',
    'content:delete',
    'content:publish',
    'media:read',
    'media:write',
    'media:delete',
    'site:read',
    'site:write',
    'users:read',
    'users:write',
    'audit:read',
  ],
  CONTENT_EDITOR: [
    'content:read',
    'content:write',
    'content:delete',
    'content:publish',
    'media:read',
    'media:write',
    'media:delete',
    'site:read',
  ],
  RECRUITER: [
    'content:read',
    'careers:read',
    'careers:write',
    'careers:delete',
    'media:read',
  ],
  AUDITOR: [
    'content:read',
    'media:read',
    'site:read',
    'audit:read',
  ],
  ADMIN: [
    'content:read',
    'content:write',
    'content:delete',
    'content:publish',
    'media:read',
    'media:write',
    'media:delete',
    'site:read',
    'site:write',
    'users:read',
    'users:write',
    'audit:read',
  ],
  EDITOR: [
    'content:read',
    'content:write',
    'content:delete',
    'content:publish',
    'media:read',
    'media:write',
    'site:read',
    'audit:read',
  ],
  AUTHOR: [
    'content:read',
    'content:write',
    'media:read',
    'media:write',
  ],
  VIEWER: [
    'content:read',
    'media:read',
    'site:read',
    'audit:read',
  ],
};

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: RoleType;
  firstName?: string;
  lastName?: string;
  avatarUrl?: string;
  permissions: string[];
}

interface LoginResult {
  success: boolean;
  requiresTwoFactor?: boolean;
  challengeToken?: string;
  emailMasked?: string;
  error?: string;
}

interface AuthContextType {
  user: AdminUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  login: (email: string, password: string) => Promise<LoginResult>;
  verifyLogin2fa: (challengeToken: string, otp: string) => Promise<LoginResult>;
  logout: () => Promise<void>;
  hasPermission: (permission: string) => boolean;
}

const AuthContext = React.createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const [user, setUser] = React.useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [theme, setTheme] = React.useState<'dark' | 'light'>('light');

  // Load saved theme preference
  React.useEffect(() => {
    const savedTheme = localStorage.getItem('gypsym_admin_theme') as 'dark' | 'light' | null;
    if (savedTheme) {
      setTheme(savedTheme);
      if (savedTheme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    } else {
      const isDark = document.documentElement.classList.contains('dark');
      setTheme(isDark ? 'dark' : 'light');
    }
  }, []);

  const toggleTheme = React.useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      localStorage.setItem('gypsym_admin_theme', next);
      if (next === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      window.dispatchEvent(new Event('gypsym_theme_changed'));
      return next;
    });
  }, []);

  // Validate active session token with backend on initial load
  React.useEffect(() => {
    let isMounted = true;

    async function checkSession() {
      const token = getAuthToken();

      if (!token) {
        if (isMounted) {
          setUser(null);
          setIsLoading(false);
        }
        return;
      }

      // Fast optimistic load from local storage to prevent flicker
      const cachedUserStr = localStorage.getItem('gypsym_admin_user');
      if (cachedUserStr) {
        try {
          const parsed = JSON.parse(cachedUserStr);
          if (isMounted && parsed?.email) {
            setUser(parsed);
          }
        } catch {
          // ignore cache parse error
        }
      }

      try {
        const response = await authService.getMe();
        const activeUser = (response as any)?.data || response;

        if (isMounted && activeUser && (activeUser as AdminUser).email) {
          setUser(activeUser as AdminUser);
          localStorage.setItem('gypsym_admin_user', JSON.stringify(activeUser));
        }
      } catch (err: any) {
        // ONLY clear cookie and redirect if the server explicitly responded with 401 Unauthorized (token invalid/expired)
        // Never clear credentials on network glitches, offline mode, or temporary server restarts (status 0, 502, 503)
        if (isMounted && err?.status === 401) {
          document.cookie = 'gypsym_admin_token=; path=/; max-age=0';
          localStorage.removeItem('gypsym_admin_token');
          localStorage.removeItem('gypsym_admin_user');
          setUser(null);

          if (pathname !== '/login') {
            router.push('/login');
          }
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    checkSession();

    return () => {
      isMounted = false;
    };
  }, [pathname, router]);

  const persistAuthSession = React.useCallback((token: string, loggedUser: AdminUser) => {
    document.cookie = `gypsym_admin_token=${token}; path=/; max-age=${7 * 24 * 60 * 60}; SameSite=Lax`;
    localStorage.setItem('gypsym_admin_token', token);
    localStorage.setItem('gypsym_admin_user', JSON.stringify(loggedUser));
    setUser(loggedUser);
  }, []);

  // Authenticate against NestJS /auth/login endpoint (initiates 2FA Email OTP)
  const login = React.useCallback(
    async (email: string, password: string): Promise<LoginResult> => {
      try {
        const res = await authService.login({ email, password });

        if ((res as any)?.requiresTwoFactor && (res as any)?.challengeToken) {
          return {
            success: true,
            requiresTwoFactor: true,
            challengeToken: (res as any).challengeToken,
            emailMasked: (res as any).emailMasked,
          };
        }

        const token = (res as any)?.token;
        const loggedUser: AdminUser = (res as any)?.user;

        if (!token || !loggedUser) {
          return { success: false, error: 'Authentication failed. No access token returned.' };
        }

        persistAuthSession(token, loggedUser);
        return { success: true };
      } catch (err: any) {
        return {
          success: false,
          error: err?.message || 'Invalid enterprise credentials or network error.',
        };
      }
    },
    [persistAuthSession]
  );

  // Verify 6-digit Email 2FA OTP to complete login
  const verifyLogin2fa = React.useCallback(
    async (challengeToken: string, otp: string): Promise<LoginResult> => {
      try {
        const res = await authService.verifyLogin2fa(challengeToken, otp);
        const token = (res as any)?.token;
        const loggedUser: AdminUser = (res as any)?.user;

        if (!token || !loggedUser) {
          return { success: false, error: '2FA verification failed. No access token returned.' };
        }

        persistAuthSession(token, loggedUser);
        return { success: true };
      } catch (err: any) {
        return {
          success: false,
          error: err?.message || 'Invalid or expired 6-digit verification code.',
        };
      }
    },
    [persistAuthSession]
  );

  // Sign out and revoke session
  const logout = React.useCallback(async () => {
    try {
      await authService.logout().catch(() => null);
    } finally {
      document.cookie = 'gypsym_admin_token=; path=/; max-age=0';
      localStorage.removeItem('gypsym_admin_token');
      localStorage.removeItem('gypsym_admin_user');
      setUser(null);
      router.push('/login');
    }
  }, [router]);

  // Dynamic role & permissions authorization check
  const hasPermission = React.useCallback(
    (requiredPermission: string): boolean => {
      if (!user) return false;
      if (user.role === 'SUPER_ADMIN') return true;

      const roleDefaults = ROLE_PERMISSIONS[user.role as RoleType] || [];
      const effectivePerms = Array.from(new Set([...(user.permissions || []), ...roleDefaults]));

      if (effectivePerms.includes('*')) return true;
      if (effectivePerms.includes(requiredPermission)) return true;

      // Wildcard check like "content:*"
      const [domain] = requiredPermission.split(':');
      if (domain && effectivePerms.includes(`${domain}:*`)) return true;

      // Map DB dot-separated permissions (e.g. cms.pages.manage, dam.media.upload)
      if (domain === 'content' && effectivePerms.some((p) => p.startsWith('cms.'))) return true;
      if (domain === 'media' && effectivePerms.some((p) => p.startsWith('dam.'))) return true;
      if (domain === 'site' && effectivePerms.some((p) => p.startsWith('settings.'))) return true;
      if (domain === 'users' && effectivePerms.some((p) => p.startsWith('iam.users'))) return true;
      if (domain === 'audit' && effectivePerms.some((p) => p.startsWith('iam.audit'))) return true;

      return false;
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        theme,
        toggleTheme,
        login,
        verifyLogin2fa,
        logout,
        hasPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
