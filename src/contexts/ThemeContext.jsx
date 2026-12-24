import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { applyTheme, initialTheme, saveTheme } from "@/lib/theme";

/** @typedef {{ theme: string, toggleTheme: () => void, isDark: boolean }} ThemeContextValue */

/** @type {import('react').Context<ThemeContextValue | null>} */
const ThemeContext = createContext(null);

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(initialTheme);

  const toggleTheme = useCallback(() => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    saveTheme(next);
    applyTheme(next);
  }, [theme]);

  const value = useMemo(() => ({ theme, toggleTheme, isDark: theme === "dark" }), [theme, toggleTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};
