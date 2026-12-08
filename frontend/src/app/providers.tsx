import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { THEMES, type ThemeName } from '@cozyarn/contracts';
import { httpRequest, setAccessToken } from '@/lib/http';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  address?: string | null;
  avatar?: string | null;
  role: string;
  status: string;
}

interface AuthContextValue {
  user: SessionUser | null;
  authReady: boolean;
  setSession: (user: SessionUser, accessToken: string) => void;
  logout: () => Promise<void>;
  toast: string | null;
  showToast: (msg: string) => void;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  authReady: false,
  setSession: () => undefined,
  logout: async () => undefined,
  toast: null,
  showToast: () => undefined,
});

export function useAuth() {
  return useContext(AuthContext);
}

interface ThemeContextValue {
  theme: ThemeName;
  setTheme: (next: ThemeName) => void;
  cycleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'cozy',
  setTheme: () => undefined,
  cycleTheme: () => undefined,
});

export function useTheme() {
  return useContext(ThemeContext);
}

function applySkinStylesheet(theme: ThemeName): void {
  document.documentElement.setAttribute('data-theme', theme);
  let link = document.getElementById('cozy-skin-link') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.id = 'cozy-skin-link';
    link.rel = 'stylesheet';
    document.head.appendChild(link);
  }
  link.href = `/themes/${theme}/skin.css`;
}

export function AppProviders({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeName>('cozy');
  const [user, setUser] = useState<SessionUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem('cozyarn_theme') as ThemeName | null;
    const initial = saved && THEMES.includes(saved) ? saved : 'cozy';
    setThemeState(initial);
    applySkinStylesheet(initial);
  }, []);

  // Silent refresh via HttpOnly cookie on app load (no long-lived token in localStorage)
  useEffect(() => {
    httpRequest<{ user: SessionUser; accessToken: string }>('/auth/refresh', {
      method: 'POST',
    })
      .then((res) => {
        setAccessToken(res.accessToken);
        setUser(res.user);
      })
      .catch(() => {
        setAccessToken(null);
        setUser(null);
      })
      .finally(() => setAuthReady(true));
  }, []);

  const setTheme = useCallback((next: ThemeName) => {
    setThemeState(next);
    localStorage.setItem('cozyarn_theme', next);
    applySkinStylesheet(next);
  }, []);

  const cycleTheme = useCallback(() => {
    const next = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length];
    setTheme(next);
  }, [theme, setTheme]);

  const setSession = useCallback((nextUser: SessionUser, accessToken: string) => {
    setAccessToken(accessToken);
    setUser(nextUser);
  }, []);

  const logout = useCallback(async () => {
    await httpRequest('/auth/logout', { method: 'POST' }).catch(() => undefined);
    setAccessToken(null);
    setUser(null);
    queryClient.clear();
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeContext.Provider value={{ theme, setTheme, cycleTheme }}>
        <AuthContext.Provider
          value={{ user, authReady, setSession, logout, toast, showToast }}
        >
          {children}
        </AuthContext.Provider>
      </ThemeContext.Provider>
    </QueryClientProvider>
  );
}
