import { Moon, Sun } from 'lucide-react';
import { useState, useEffect } from 'react';

function ThemeToggle() {
  const [dark, setDark] = useState(() => {
    return document.documentElement.classList.contains('dark');
  });

  useEffect(() => {
    if (dark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('vinly-theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('vinly-theme', 'light');
    }
  }, [dark]);

  return (
    <button
      onClick={() => setDark(!dark)}
      className="flex items-center justify-center w-11 h-11 rounded-full text-th-text-sub hover:text-th-accent hover:bg-th-elevated transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-th-accent"
      aria-label={dark ? 'Licht thema' : 'Donker thema'}
    >
      {dark ? (
        <Sun className="w-5 h-5" aria-hidden="true" />
      ) : (
        <Moon className="w-5 h-5" aria-hidden="true" />
      )}
    </button>
  );
}

export default ThemeToggle;
