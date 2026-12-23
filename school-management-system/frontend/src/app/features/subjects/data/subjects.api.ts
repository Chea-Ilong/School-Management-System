import { Injectable } from '@angular/core';
import { TTL_LONG } from '../../../core/services/api-response';
import { FeatureApi, PaginatedResult } from '../../../core/services/feature-api';
import { SubjectRow } from './subjects.types';

@Injectable({ providedIn: 'root' })
export class SubjectsApi extends FeatureApi {
  list(): Promise<SubjectRow[]> {
    return this.get('/subjects', TTL_LONG);
  }

  listPage(page = 1, limit = 10): Promise<PaginatedResult<SubjectRow>> {
    return this.getPage('/subjects', page, limit, TTL_LONG);
  }

  create(payload: Partial<SubjectRow>): Promise<SubjectRow> {
    return this.post('/subjects', payload);
  }

  remove(id: string): Promise<SubjectRow> {
    return this.delete(`/subjects/${id}`);
  }
}
