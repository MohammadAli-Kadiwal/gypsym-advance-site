'use client';

import * as React from 'react';

type Theme = 'dark' | 'light' | 'system';

interface ThemeContextType {
  theme: Theme;
  resolvedTheme: 'dark' | 'light';
  setTheme: (theme: Theme) => void;
}

const ThemeContext = React.createContext<ThemeContextType | undefined>(undefined);

const STORAGE_KEY = 'gypsym_theme';

export function ThemeProvider({
  children,
  defaultTheme = 'light',
}: {
  children: React.ReactNode;
  defaultTheme?: Theme;
}) {
  const [theme, setThemeState] = React.useState<Theme>(defaultTheme);
  const [resolvedTheme, setResolvedTheme] = React.useState<'dark' | 'light'>(
    defaultTheme === 'dark' ? 'dark' : 'light'
  );

  // Sync state on mount: only use localStorage if the user explicitly toggled theme previously
  React.useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as Theme | null;
      if (saved === 'light' || saved === 'dark' || saved === 'system') {
        setThemeState(saved);
      } else {
        setThemeState(defaultTheme);
      }
    } catch {
      // Ignore localStorage access errors
    }
  }, [defaultTheme]);

  // Update DOM and resolved theme
  React.useEffect(() => {
    const root = document.documentElement;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      let active: 'dark' | 'light';
      if (theme === 'system') {
        active = mediaQuery.matches ? 'dark' : 'light';
      } else {
        active = theme;
      }

      setResolvedTheme(active);
      root.classList.remove('light', 'dark');
      root.classList.add(active);
      root.style.colorScheme = active;
    };

    applyTheme();

    if (theme === 'system') {
      const handler = () => applyTheme();
      mediaQuery.addEventListener('change', handler);
      return () => mediaQuery.removeEventListener('change', handler);
    }
    return undefined;
  }, [theme]);

  const setTheme = React.useCallback((newTheme: Theme) => {
    setThemeState(newTheme);
    try {
      localStorage.setItem(STORAGE_KEY, newTheme);
      document.cookie = `${STORAGE_KEY}=${newTheme}; path=/; max-age=31536000; SameSite=Lax`;
    } catch {
      // Ignore storage exceptions
    }
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = React.useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

/**
 * Script injected into <head> to prevent theme flash (FOUC) before hydration.
 */
export function getThemeInitScript(defaultTheme: Theme = 'light'): string {
  const safeDefault = defaultTheme === 'dark' || defaultTheme === 'system' ? defaultTheme : 'light';
  return `
(function() {
  try {
    var stored = localStorage.getItem('${STORAGE_KEY}');
    var systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var defaultSetting = '${safeDefault}';
    try {
      var brandRaw = localStorage.getItem('gypsym_branding_settings');
      if (brandRaw) {
        var parsed = JSON.parse(brandRaw);
        if (parsed.defaultTheme) {
          defaultSetting = parsed.defaultTheme;
        }
      }
    } catch(err) {}

    var active = '${safeDefault === 'dark' ? 'dark' : 'light'}';
    if (stored === 'light') {
      active = 'light';
    } else if (stored === 'dark') {
      active = 'dark';
    } else if (stored === 'system') {
      active = systemDark ? 'dark' : 'light';
    } else if (defaultSetting === 'light') {
      active = 'light';
    } else if (defaultSetting === 'system') {
      active = systemDark ? 'dark' : 'light';
    } else if (defaultSetting === 'dark') {
      active = 'dark';
    }
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(active);
    document.documentElement.style.colorScheme = active;
  } catch (e) {}
})();
`;
}

export const themeInitScript = getThemeInitScript('light');
