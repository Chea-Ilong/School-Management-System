import { Injectable } from '@angular/core';
import { TTL_SHORT } from '../../../core/services/api-response';
import { FeatureApi, PaginatedResult } from '../../../core/services/feature-api';
import { ClassSubjectRow } from './class-subjects.types';

@Injectable({ providedIn: 'root' })
export class ClassSubjectsApi extends FeatureApi {
  list(): Promise<ClassSubjectRow[]> {
    return this.get('/class-subjects', TTL_SHORT);
  }

  listPage(page = 1, limit = 10): Promise<PaginatedResult<ClassSubjectRow>> {
    return this.getPage('/class-subjects', page, limit, TTL_SHORT);
  }

  create(payload: Partial<ClassSubjectRow>): Promise<ClassSubjectRow> {
    return this.post('/class-subjects', payload);
  }

  remove(id: string): Promise<ClassSubjectRow> {
    return this.delete(`/class-subjects/${id}`);
  }

  listByTeacher(teacherId: string): Promise<ClassSubjectRow[]> {
    return this.get(`/class-subjects?teacher_id=${teacherId}`, TTL_SHORT);
  }
}
