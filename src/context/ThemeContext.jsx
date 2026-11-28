import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';

const THEME_STORAGE_KEY = 'retailflow_theme';

const ThemeContext = createContext(null);

function getSystemTheme() {
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

function readStoredTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return null;
}

export function ThemeProvider({ children }) {
  const [preference, setPreference] = useState(() => readStoredTheme() || 'system');
  const [systemTheme, setSystemTheme] = useState(() => getSystemTheme());

  const resolvedTheme = preference === 'system' ? systemTheme : preference;
  const isDark = resolvedTheme === 'dark';

  // Listen to OS color scheme changes
  useEffect(() => {
    if (!window.matchMedia) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e) => {
      setSystemTheme(e.matches ? 'dark' : 'light');
    };
    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, []);

  // Sync cross-tab storage changes
  useEffect(() => {
    const handleStorage = (e) => {
      if (e.key === THEME_STORAGE_KEY) {
        if (e.newValue === 'light' || e.newValue === 'dark') {
          setPreference(e.newValue);
        } else {
          setPreference('system');
        }
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Apply .dark class and <meta name="color-scheme">
  useEffect(() => {
    const root = document.documentElement;
    const meta = document.querySelector('meta[name="color-scheme"]');

    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    if (meta) {
      meta.setAttribute(
        'content',
        preference === 'system' ? 'light dark' : preference
      );
    }
  }, [resolvedTheme, preference]);

  const setTheme = useCallback((nextPreference) => {
    setPreference(nextPreference);
    try {
      if (nextPreference === 'light' || nextPreference === 'dark') {
        localStorage.setItem(THEME_STORAGE_KEY, nextPreference);
      } else {
        localStorage.removeItem(THEME_STORAGE_KEY);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const toggleTheme = useCallback(() => {
    const target = resolvedTheme === 'dark' ? 'light' : 'dark';
    setTheme(target);
  }, [resolvedTheme, setTheme]);

  return (
    <ThemeContext.Provider
      value={{
        theme: resolvedTheme,
        preference,
        systemTheme,
        isDark,
        setTheme,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
