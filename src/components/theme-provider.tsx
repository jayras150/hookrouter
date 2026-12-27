"use client";

import { createContext, useContext, useEffect, useState } from "react";

type Theme = "dark" | "light" | "system";
type ThemeProviderContextValue = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  resolvedTheme: string;
};

const ThemeProviderContext = createContext<ThemeProviderContextValue | undefined>(
  undefined
);

export function useThemeContext() {
  const context = useContext(ThemeProviderContext);
  if (!context) {
    throw new Error("useThemeContext must be used within a ThemeProvider");
  }
  return context;
}

export function ThemeProvider({
  children,
  attribute = "class",
  defaultTheme = "system",
  enableSystem = true,
  disableTransitionOnChange = false,
}: {
  children: React.ReactNode;
  attribute?: "class" | "data-theme";
  defaultTheme?: Theme;
  enableSystem?: boolean;
  disableTransitionOnChange?: boolean;
}) {
  const [mounted, setMounted] = useState(false);
  const [theme, setThemeState] = useState<Theme>(defaultTheme);
  const [resolvedTheme, setResolvedTheme] = useState<string>("light");

  useEffect(() => {
    setMounted(true);
    
    // Get initial theme from localStorage or system preference
    const storedTheme = localStorage.getItem("theme") as Theme | null;
    const initialTheme = storedTheme || defaultTheme;
    setThemeState(initialTheme);
    
    // Resolve the actual theme value
    const resolveTheme = (t: Theme): string => {
      if (t === "system") {
        return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      }
      return t;
    };
    
    setResolvedTheme(resolveTheme(initialTheme));
    
    // Listen for system theme changes
    if (enableSystem) {
      const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
      const handleChange = () => {
        if (theme === "system") {
          setResolvedTheme(mediaQuery.matches ? "dark" : "light");
        }
      };
      mediaQuery.addEventListener("change", handleChange);
      return () => mediaQuery.removeEventListener("change", handleChange);
    }
  }, [defaultTheme, enableSystem, theme]);

  const setTheme = (newTheme: Theme) => {
    if (disableTransitionOnChange) {
      document.documentElement.classList.add("theme-transition-disabled");
      window.setTimeout(() => {
        document.documentElement.classList.remove("theme-transition-disabled");
      }, 0);
    }
    localStorage.setItem("theme", newTheme);
    setThemeState(newTheme);
    setResolvedTheme(newTheme === "system" 
      ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
      : newTheme
    );
  };

  // Apply theme to document
  useEffect(() => {
    if (!mounted) return;
    
    const root = document.documentElement;
    if (attribute === "class") {
      root.classList.remove("light", "dark");
      root.classList.add(resolvedTheme);
    } else if (attribute === "data-theme") {
      root.setAttribute("data-theme", resolvedTheme);
    }
  }, [mounted, resolvedTheme, attribute]);

  if (!mounted) {
      return (
        <ThemeProviderContext.Provider value={{ theme, setTheme, resolvedTheme }}>
          <div style={{ display: "contents" }}>{children}</div>
        </ThemeProviderContext.Provider>
      );
  }

  return (
    <ThemeProviderContext.Provider value={{ theme, setTheme, resolvedTheme }}>
      {children}
    </ThemeProviderContext.Provider>
  );
}