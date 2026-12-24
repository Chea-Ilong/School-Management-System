import { Injectable } from '@angular/core';
import { TTL_SHORT } from './api-response';
import { FeatureApi } from './feature-api';

export interface MeResponse {
  authUser: { id: string; email?: string };
  appUser: { id: string; role: 'admin' | 'teacher' | 'student' };
  profile: { id: string; user_id: string } | null;
}

@Injectable({ providedIn: 'root' })
export class CurrentUserApi extends FeatureApi {
  me(): Promise<MeResponse> {
    return this.get('/auth/me', TTL_SHORT);
  }
}
