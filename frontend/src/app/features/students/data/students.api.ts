import { Injectable } from '@angular/core';
import { TTL_SHORT } from '../../../core/services/api-response';
import { FeatureApi, PaginatedResult } from '../../../core/services/feature-api';
import { StudentRow, StudentSummaryRow } from './students.types';

@Injectable({ providedIn: 'root' })
export class StudentsApi extends FeatureApi {
  list(): Promise<StudentRow[]> {
    return this.get('/students', TTL_SHORT);
  }

  listPage(page = 1, limit = 10): Promise<PaginatedResult<StudentRow>> {
    return this.getPage('/students', page, limit, TTL_SHORT);
  }

  create(payload: Partial<StudentRow>): Promise<StudentRow> {
    return this.post('/students', payload);
  }

  remove(id: string): Promise<StudentRow> {
    return this.delete(`/students/${id}`);
  }

  listSummaries(): Promise<StudentSummaryRow[]> {
    return this.get('/students', TTL_SHORT);
  }
}
