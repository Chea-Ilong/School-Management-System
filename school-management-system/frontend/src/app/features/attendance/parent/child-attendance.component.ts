import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AttendanceApi } from '../data/attendance.api';
import { ChildAttendance } from '../data/attendance.types';
import { ChildPickerComponent } from '../../parents/components/child-picker.component';
import { ChildRecordsPage } from '../../parents/components/child-records-page';

@Component({
  selector: 'app-child-attendance',
  standalone: true,
  imports: [CommonModule, ChildPickerComponent],
  template: `
    <h2 class="page-title">Child Attendance</h2>
    <p class="page-subtitle mb-4">View your child's attendance records.</p>

    <app-child-picker [students]="students" [selectedId]="selectedStudentId" (selectedIdChange)="selectStudent($event)" />

    @if (error) {
<p class="page-error">{{ error }}</p>
}

    @if (loading) {
<section class="app-card page-state">
      <p class="page-state-text">Loading...</p>
    </section>
}

    @if (!loading && records.length) {
<section class="app-card app-table-wrap">
      <table class="app-table">
        <thead><tr class="text-left text-gray-500 text-sm"><th>Date</th><th>Status</th></tr></thead>
        <tbody>
          @for (item of records; track item) {
<tr class="border-t">
            <td class="py-2">{{ item.date | date }}</td>
            <td>
              <span class="status-pill capitalize" [ngClass]="{
                'bg-green-100 text-green-800': item.status === 'present',
                'bg-red-100 text-red-800': item.status === 'absent',
                'bg-yellow-100 text-yellow-800': item.status === 'late',
                'bg-brand-primary/10 text-brand-primary': item.status === 'excused'
              }">{{ item.status }}</span>
            </td>
          </tr>
}
        </tbody>
      </table>
    </section>
}

    @if (!loading && selectedStudentId && !records.length) {
<section class="app-card page-state">
      <p class="page-state-title">No attendance records</p>
    </section>
}
  `
})
export class ChildAttendanceComponent extends ChildRecordsPage<ChildAttendance> {
  private readonly attendanceApi = inject(AttendanceApi);
  protected readonly loadErrorMessage = 'Failed to load attendance records';

  protected fetchRecords(studentId: string): Promise<ChildAttendance[]> {
    return this.attendanceApi.listForChild(studentId);
  }
}
