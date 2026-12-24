import { Injectable } from '@angular/core';
import { TTL_SHORT } from '../../../core/services/api-response';
import { FeatureApi, PaginatedResult } from '../../../core/services/feature-api';
import { UserCreatePayload, UserRow } from './users.types';

@Injectable({ providedIn: 'root' })
export class UsersApi extends FeatureApi {
  list(): Promise<UserRow[]> {
    return this.get('/users', TTL_SHORT);
  }

  listPage(page = 1, limit = 10): Promise<PaginatedResult<UserRow>> {
    return this.getPage('/users', page, limit, TTL_SHORT);
  }

  create(payload: UserCreatePayload): Promise<UserRow> {
    return this.post('/users', payload);
  }
}
