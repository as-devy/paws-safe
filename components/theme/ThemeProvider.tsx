"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { DEFAULT_THEME, readTheme, THEME_KEY, type Theme } from "./theme";

type ThemeContextValue = {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readStoredTheme() {
  try {
    return readTheme(localStorage.getItem(THEME_KEY));
  } catch {
    // The cookie and the toggle still work when storage is blocked.
    return undefined;
  }
}

function setThemeCookie(theme: Theme) {
  document.cookie = `${THEME_KEY}=${theme}; path=/; max-age=31536000; SameSite=Lax`;
}

function persistTheme(theme: Theme) {
  setThemeCookie(theme);
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // The cookie already records the choice for the server render.
  }
}

function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  document.documentElement.style.colorScheme = theme;
}

export function ThemeProvider({
  children,
  initialTheme = DEFAULT_THEME,
}: {
  children: ReactNode;
  initialTheme?: Theme;
}) {
  const [theme, setThemeState] = useState<Theme>(initialTheme);

  useEffect(() => {
    const stored = readStoredTheme();
    const next = stored ?? initialTheme;

    // Keep older localStorage preferences when the server cookie is missing.
    // Do not record the default as a user choice on an unconfigured browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sync the server render with a stored browser preference
    setThemeState(next);
    applyTheme(next);
    if (stored) setThemeCookie(stored);
  }, [initialTheme]);

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
    persistTheme(next);
    applyTheme(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [setTheme, theme]);

  const value = useMemo(
    () => ({ theme, toggleTheme, setTheme }),
    [theme, toggleTheme, setTheme],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return ctx;
}
