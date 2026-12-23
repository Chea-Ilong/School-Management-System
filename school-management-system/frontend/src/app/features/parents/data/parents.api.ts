import { Injectable } from '@angular/core';
import { TTL_SHORT } from '../../../core/services/api-response';
import { FeatureApi } from '../../../core/services/feature-api';
import { ParentCreatePayload, ParentLinkedStudentRow, ParentRow, ParentStudentLinkResult } from './parents.types';

@Injectable({ providedIn: 'root' })
export class ParentsApi extends FeatureApi {
  list(): Promise<ParentRow[]> {
    return this.get('/parents', TTL_SHORT);
  }

  create(payload: ParentCreatePayload): Promise<ParentRow> {
    return this.post('/parents', payload);
  }

  listLinkedStudents(parentId: string): Promise<ParentLinkedStudentRow[]> {
    return this.get(`/parents/${parentId}/students`);
  }

  linkStudent(parentId: string, studentId: string, relationshipType = 'guardian'): Promise<ParentStudentLinkResult> {
    return this.post(`/parents/${parentId}/students/${studentId}`, { relationship_type: relationshipType });
  }

  unlinkStudent(parentId: string, studentId: string): Promise<ParentStudentLinkResult> {
    return this.delete(`/parents/${parentId}/students/${studentId}`);
  }

  // The signed-in parent's own children.
  listMyChildren(): Promise<ParentLinkedStudentRow[]> {
    return this.get('/parents/students');
  }
}
