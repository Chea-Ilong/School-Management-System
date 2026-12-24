import { Injectable } from '@angular/core';
import { TTL_MEDIUM } from '../../../core/services/api-response';
import { FeatureApi, PaginatedResult } from '../../../core/services/feature-api';
import { ClassRow } from './classes.types';

@Injectable({ providedIn: 'root' })
export class ClassesApi extends FeatureApi {
  list(): Promise<ClassRow[]> {
    return this.get('/classes', TTL_MEDIUM);
  }

  listPage(page = 1, limit = 10): Promise<PaginatedResult<ClassRow>> {
    return this.getPage('/classes', page, limit, TTL_MEDIUM);
  }

  create(payload: Partial<ClassRow>): Promise<ClassRow> {
    return this.post('/classes', payload);
  }

  remove(id: string): Promise<ClassRow> {
    return this.delete(`/classes/${id}`);
  }
}
