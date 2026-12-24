import { Injectable } from '@angular/core';
import { TTL_SHORT } from '../../../core/services/api-response';
import { FeatureApi, PaginatedResult } from '../../../core/services/feature-api';
import { EnrollmentRow } from './enrollments.types';

@Injectable({ providedIn: 'root' })
export class EnrollmentsApi extends FeatureApi {
  list(): Promise<EnrollmentRow[]> {
    return this.get('/enrollments', TTL_SHORT);
  }

  listPage(page = 1, limit = 10): Promise<PaginatedResult<EnrollmentRow>> {
    return this.getPage('/enrollments', page, limit, TTL_SHORT);
  }

  create(payload: Partial<EnrollmentRow>): Promise<EnrollmentRow> {
    return this.post('/enrollments', payload);
  }

  remove(id: string): Promise<EnrollmentRow> {
    return this.delete(`/enrollments/${id}`);
  }
}
