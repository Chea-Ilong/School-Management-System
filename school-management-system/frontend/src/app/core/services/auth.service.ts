import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoginPayload } from '../models/auth.model';
import { AppUser } from '../models/user.model';
import { RequestCacheService } from './request-cache.service';
import { SessionService } from './session.service';
import { normalizeHttpError } from '../utils/http-error';

interface LoginResponse {
  success: boolean;
  data: {
    token: string;
    appUser: AppUser;
  };
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly sessionService = inject(SessionService);
  private readonly requestCache = inject(RequestCacheService);
  async login(payload: LoginPayload): Promise<void> {
    try {
      this.requestCache.clear();
      const response = await firstValueFrom(this.http.post<LoginResponse>(`${environment.apiUrl}/auth/login`, payload));

      this.sessionService.setSession({
        token: response.data.token,
        appUser: response.data.appUser
      });
    } catch (error) {
      throw normalizeHttpError(error);
    }
  }

  async logout(): Promise<void> {
    try {
      await firstValueFrom(this.http.post(`${environment.apiUrl}/auth/logout`, {}));
    } catch {
      // Clearing the local session is still correct when the server is unavailable.
    } finally {
      this.requestCache.clear();
      this.sessionService.clearSession();
    }
  }
}
