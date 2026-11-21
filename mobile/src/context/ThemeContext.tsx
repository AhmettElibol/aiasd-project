import React, { createContext, useContext, useState } from 'react';

export interface ThemeColors {
  bg: string;
  containerBg: string;
  cardBg: string;
  cardInnerBg: string;
  border: string;
  divider: string;
  text: string;
  textMuted: string;
  primary: string;
  badgeBg: string;
  tabBarBg: string;
}

const LIGHT_COLORS: ThemeColors = {
  bg: '#f8fafc',
  containerBg: '#ffffff',
  cardBg: '#f8fafc',
  cardInnerBg: '#f1f5f9',
  border: '#e2e8f0',
  divider: '#e2e8f0',
  text: '#0f172a',
  textMuted: '#64748b',
  primary: '#6366f1',
  badgeBg: '#f1f5f9',
  tabBarBg: '#ffffff',
};

const DARK_COLORS: ThemeColors = {
  bg: '#090d16',
  containerBg: '#111827',
  cardBg: '#161f33',
  cardInnerBg: '#1e293b',
  border: '#1f2937',
  divider: '#1f2937',
  text: '#f8fafc',
  textMuted: '#94a3b8',
  primary: '#6366f1',
  badgeBg: '#1e293b',
  tabBarBg: '#0f172a',
};

interface ThemeContextType {
  isDark: boolean;
  colors: ThemeColors;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType>({
  isDark: false,
  colors: LIGHT_COLORS,
  toggleTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [isDark, setIsDark] = useState(false);

  const toggleTheme = () => setIsDark((prev) => !prev);
  const colors = isDark ? DARK_COLORS : LIGHT_COLORS;

  return (
    <ThemeContext.Provider value={{ isDark, colors, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);