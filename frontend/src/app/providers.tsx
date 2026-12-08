import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { THEMES, type ThemeName } from '@cozyarn/contracts';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

interface ThemeContextValue {
  theme: ThemeName;
  cycleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'cozy',
  cycleTheme: () => undefined,
});

export function useTheme() {
  return useContext(ThemeContext);
}

export function AppProviders({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeName>('cozy');

  useEffect(() => {
    const saved = localStorage.getItem('cozyarn_theme') as ThemeName | null;
    if (saved && THEMES.includes(saved)) {
      setTheme(saved);
      document.documentElement.setAttribute('data-theme', saved);
    }
  }, []);

  const cycleTheme = () => {
    const next = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length];
    setTheme(next);
    localStorage.setItem('cozyarn_theme', next);
    document.documentElement.setAttribute('data-theme', next);
  };

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeContext.Provider value={{ theme, cycleTheme }}>{children}</ThemeContext.Provider>
    </QueryClientProvider>
  );
}
