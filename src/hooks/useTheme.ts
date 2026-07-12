import { useState, useEffect } from 'react';

export function useTheme() {
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('gg-theme');
    if (saved) return saved === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('gg-theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('gg-theme', 'light');
    }
  }, [isDark]);

  return { isDark, toggle: () => setIsDark(p => !p) };
}
