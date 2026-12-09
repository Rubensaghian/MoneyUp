import { useSyncExternalStore } from 'react';
import type { ThemeMode } from '@astryxdesign/core/theme';

const key = 'themeMode';
const listeners = new Set<() => void>();

function read(): ThemeMode {
  try {
    const value = localStorage.getItem(key);
    return value === 'light' || value === 'dark' ? value : 'system';
  } catch {
    return 'system'; // storage blocked by the browser
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function setThemeMode(mode: ThemeMode) {
  try {
    localStorage.setItem(key, mode);
  } catch { /* storage blocked: the choice is not saved and the theme stays on system */ }
  listeners.forEach(listener => listener());
}

export const useThemeMode = () => useSyncExternalStore(subscribe, read);
