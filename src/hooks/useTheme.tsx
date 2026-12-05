import { createContext, useContext, useEffect, useState, ReactNode } from "react";

type Theme = "dark" | "light";
export type Design = "classic" | "modern" | "youtube";

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
  design: Design;
  setDesign: (d: Design) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    const stored = localStorage.getItem("sonitv-theme");
    return (stored === "light" || stored === "dark") ? stored : "dark";
  });
  const [design, setDesignState] = useState<Design>(() => {
    const stored = localStorage.getItem("sonitv-design");
    return stored === "modern" || stored === "youtube" ? stored : "classic";
  });

  useEffect(() => {
    localStorage.setItem("sonitv-theme", theme);
    document.documentElement.classList.toggle("light", theme === "light");
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("sonitv-design", design);
    document.documentElement.classList.toggle("design-modern", design === "modern");
    document.documentElement.classList.toggle("design-youtube", design === "youtube");
  }, [design]);

  const toggleTheme = () => setThemeState((prev) => (prev === "dark" ? "light" : "dark"));
  const setTheme = (t: Theme) => setThemeState(t);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme, design, setDesign: setDesignState }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within ThemeProvider");
  return context;
}
