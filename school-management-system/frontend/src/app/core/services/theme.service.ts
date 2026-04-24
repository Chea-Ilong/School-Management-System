import { Injectable, signal } from '@angular/core';

const THEME_KEY = 'school_mgmt_theme';

type ThemeMode = 'light' | 'dark';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly mode = signal<ThemeMode>('light');

  initialize(): void {
    const stored = this.readStoredTheme();
    const preferred = stored || this.getPreferredTheme();
    this.setTheme(preferred);
  }

  toggle(): void {
    const next = this.mode() === 'dark' ? 'light' : 'dark';
    this.setTheme(next);
  }

  private setTheme(mode: ThemeMode): void {
    this.mode.set(mode);
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', mode);
    }
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(THEME_KEY, mode);
    }
  }

  private readStoredTheme(): ThemeMode | null {
    if (typeof localStorage === 'undefined') {
      return null;
    }
    const value = localStorage.getItem(THEME_KEY);
    return value === 'dark' || value === 'light' ? value : null;
  }

  private getPreferredTheme(): ThemeMode {
    if (typeof window === 'undefined' || !window.matchMedia) {
      return 'light';
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
}
