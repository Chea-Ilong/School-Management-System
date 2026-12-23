import { Injectable } from '@angular/core';
import { TTL_SHORT } from '../../../core/services/api-response';
import { FeatureApi } from '../../../core/services/feature-api';
import { AttendanceRow, ChildAttendance, StudentAttendanceRow } from './attendance.types';

@Injectable({ providedIn: 'root' })
export class AttendanceApi extends FeatureApi {
  listMarkedBy(teacherId: string): Promise<AttendanceRow[]> {
    return this.get(`/attendance?marked_by=${teacherId}`, TTL_SHORT);
  }

  listForStudent(studentId: string): Promise<StudentAttendanceRow[]> {
    return this.get(`/students/${studentId}/attendance`, TTL_SHORT);
  }

  listForChild(studentId: string): Promise<ChildAttendance[]> {
    return this.get(`/parents/students/${studentId}/attendance`);
  }

  create(payload: Partial<AttendanceRow>): Promise<AttendanceRow> {
    return this.post('/attendance', payload);
  }
}
