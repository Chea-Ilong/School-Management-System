import { Injectable } from '@angular/core';
import { TTL_SHORT } from '../../../core/services/api-response';
import { FeatureApi } from '../../../core/services/feature-api';
import { ChildGrade, GradeRow, StudentGradeRow } from './grades.types';

@Injectable({ providedIn: 'root' })
export class GradesApi extends FeatureApi {
  listByTeacher(teacherId: string): Promise<GradeRow[]> {
    return this.get(`/grades?graded_by=${teacherId}`, TTL_SHORT);
  }

  listForStudent(studentId: string): Promise<StudentGradeRow[]> {
    return this.get(`/students/${studentId}/grades`, TTL_SHORT);
  }

  listForChild(studentId: string): Promise<ChildGrade[]> {
    return this.get(`/parents/students/${studentId}/grades`);
  }

  create(payload: Partial<GradeRow>): Promise<GradeRow> {
    return this.post('/grades', payload);
  }
}
