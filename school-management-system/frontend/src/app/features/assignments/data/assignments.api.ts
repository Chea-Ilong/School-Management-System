import { Injectable } from '@angular/core';
import { TTL_SHORT } from '../../../core/services/api-response';
import { FeatureApi } from '../../../core/services/feature-api';
import { AssignmentRow, ChildAssignment, StudentAssignmentRow, SubmissionRow } from './assignments.types';

@Injectable({ providedIn: 'root' })
export class AssignmentsApi extends FeatureApi {
  listByTeacher(teacherId: string): Promise<AssignmentRow[]> {
    return this.get(`/assignments?created_by=${teacherId}`, TTL_SHORT);
  }

  listForCurrentStudent(): Promise<StudentAssignmentRow[]> {
    return this.get('/assignments', TTL_SHORT);
  }

  listForChild(studentId: string): Promise<ChildAssignment[]> {
    return this.get(`/parents/students/${studentId}/assignments`);
  }

  create(payload: Partial<AssignmentRow>): Promise<AssignmentRow> {
    return this.post('/assignments', payload);
  }

  listSubmissions(): Promise<SubmissionRow[]> {
    return this.get('/submissions', TTL_SHORT);
  }

  saveSubmission(
    payload: FormData | Pick<SubmissionRow, 'assignment_id' | 'submission_text' | 'submission_url'>
  ): Promise<SubmissionRow> {
    return this.post('/submissions', payload);
  }
}
