import { Injectable, signal } from '@angular/core';
import { SessionState } from '../models/auth.model';

const STORAGE_KEY = 'school_mgmt_session';
const EMPTY_SESSION: SessionState = { token: null, appUser: null };

@Injectable({ providedIn: 'root' })
export class SessionService {
  readonly state = signal<SessionState>(this.loadSession());

  get token(): string | null {
    return this.state().token;
  }

  get role(): string | null {
    return this.state().appUser?.role ?? null;
  }

  setSession(nextState: SessionState): void {
    this.state.set(nextState);
    if (this.canUseStorage()) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    }
  }

  clearSession(): void {
    this.state.set(EMPTY_SESSION);
    if (this.canUseStorage()) {
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  private loadSession(): SessionState {
    if (!this.canUseStorage()) return EMPTY_SESSION;

    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_SESSION;

    try {
      return JSON.parse(raw) as SessionState;
    } catch {
      localStorage.removeItem(STORAGE_KEY);
      return EMPTY_SESSION;
    }
  }

  private canUseStorage(): boolean {
    return typeof localStorage !== 'undefined';
  }
}
