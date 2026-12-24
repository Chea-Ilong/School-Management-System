import { Injectable } from '@angular/core';
import { TTL_SHORT } from '../../../core/services/api-response';
import { FeatureApi, PaginatedResult } from '../../../core/services/feature-api';
import { TeacherRow } from './teachers.types';

@Injectable({ providedIn: 'root' })
export class TeachersApi extends FeatureApi {
  list(): Promise<TeacherRow[]> {
    return this.get('/teachers', TTL_SHORT);
  }

  listPage(page = 1, limit = 10): Promise<PaginatedResult<TeacherRow>> {
    return this.getPage('/teachers', page, limit, TTL_SHORT);
  }

  create(payload: Partial<TeacherRow>): Promise<TeacherRow> {
    return this.post('/teachers', payload);
  }

  remove(id: string): Promise<TeacherRow> {
    return this.delete(`/teachers/${id}`);
  }
}
